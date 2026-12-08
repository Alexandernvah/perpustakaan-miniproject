import fs from "node:fs";
import https from "node:https";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { pool } from "./database.js";

const privateKey = fs.readFileSync(path.resolve(import.meta.dirname, "certifikat", "server.key"));
const certificate = fs.readFileSync(path.resolve(import.meta.dirname, "certifikat", "server.crt"));

const server = https.Server({
  key: privateKey,
  cert: certificate,
});

function getBody(req){
    return new Promise((resolve, reject) =>{
        let data = "";

        req.on("data", (chunk) =>{
            data += chunk.toString();
        });

        req.on("end", () => resolve(data));
        req.on("error",(err) => reject(err));
    });
}

function getCookies(req){
    const result = {};
    const headerCookie = req.headers.cookie;

    if (!headerCookie){
        return result;
    }

    const daftarCookie = headerCookie.split(";");

    for(let i = 0; i < daftarCookie.length; i++){
        const cookieItem = daftarCookie[i].trim();
        const keyValue = cookieItem.split("=");
        const key = keyValue[0];
        const value = keyValue[1];

        result[key] = value;
    }

    return result;
}

async function cekSesi(req) {
    const cookies = getCookies(req);
    if (!cookies || !cookies.id_session){
        return false;
    }

    const idSession = cookies.id_session;

    const result = await pool.query(
        "SELECT * FROM sessions WHERE id_session = $1",
        [idSession]
    );

    if(result.rows.length === 0){
        return false;
    }

    const sesi = result.rows[0];
    if(sesi.expires && Number(sesi.expires) <= Date.now()){
        await pool.query("DELETE FROM sessions WHERE id_session = $1", [idSession]);
        return false;
    }

    return true;
}

function forwardRequest(port, req, res){
    const options = {
        hostname: "localhost",
        port: port,
        path: req.url,
        method: req.method,
        headers: req.headers,
    };

    const requestProxy = http.request(options, (requestProxy) =>{
        res.writeHead(requestProxy.statusCode, requestProxy.headers);
        requestProxy.pipe(res);
    });

    requestProxy.on("error", (err) =>{
        console.error(`Gagal terhubung server port ${port}`, err.message);
        res.writeHead(502, {"Content-Type": "text/plain"});
        res.end("Server reverse proxy belum dijalankan.");
    });

    req.pipe(requestProxy);
}

server.on("request", async (req,res) =>{
    try{
        const method = req.method;
        const urlBroke = req.url;
    
    if(method === "GET" && (urlBroke === "/" || urlBroke === "/beranda" ||urlBroke === "/katalog" || urlBroke === "/beranda.css" || urlBroke === "/katalog.css" || urlBroke.startsWith("/assets/katalogPictures/"))){
        forward (req, res);
        return;
    }
    
    if(method === "GET" && urlBroke === "/login"){
        const filePath = path.resolve(import.meta.dirname, "public", "login.html");
        res.writeHead(200, {
            "Content-Type": "text/html",
            "Content-Encoding": "gzip",
        });
        fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
        return;
    }

    if(method === "GET" && urlBroke === "/login.css"){
        const filePath = path.resolve(import.meta.dirname, "public", "login.css");
        res.writeHead(200, {
            "Content-Type": "text/css",
            "Content-Encoding": "gzip",
        });
        fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
        return;
    }

    if(method === "GET" && urlBroke === "/assets/logoperpustakaan.png"){
        const filePath = path.resolve(import.meta.dirname, "public", "assets", "logoperpustakaan.png");
        res.writeHead(200, {
            "Content-Type": "image/png"
        });
        fs.createReadStream(filePath).pipe(res);
        return;
    }

    if(method === "GET" && urlBroke === "/assets/latarbelakang.jpg"){
        const filePath = path.resolve(import.meta.dirname, "public", "assets", "latarbelakang.jpg");
        res.writeHead(200, {
            "Content-Type": "image/jpeg"
        });
        fs.createReadStream(filePath).pipe(res);
        return;
    }

    if(method === "POST" && urlBroke === "/login"){
        const body = await getBody(req);
        const params = new URLSearchParams(body);
        const email = params.get("email");
        const password = params.get ("password");

        const userResult = await pool.query(
            "SELECT ID FROM users WHERE email = $1 AND password = $2",
            [email, password]
        );

        if(userResult.rows.length === 0){
            res.writeHead(302, {
                Location: "/login"
            });
            res.end();
            return;
        }

        const idUser = userResult.rows[0].id;
        const idSession = crypto.randomBytes(32).toString("hex");
        const expires = Date.now() + 3600 * 1000;

        await pool.query(
            "INSERT INTO sessions (id_session, id_user, expires) VALUES ($1, $2, $3)",
            [idSession, idUser, expires]
        );

        res.writeHead(302, {
            "Set-Cookie": `id_session=${idSession}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=3600`,
            "Location": "/member",
        });
        res.end();
        return;
    }
    
    const ruteServer2 = [
        "/member",
        "/member.css",
        "/assets/filosofiTeras.jpg",
        "/assets/seporsiMieAyam.jpg",
    ];

    if(method === "GET" && ruteServer2.includes(urlBroke)){
        const sudahLogin = await cekSesi(req);
        if(!sudahLogin){
            res.writeHead(302, {
                Location: "/login"
            });
            res.end();
            return;
        }
        forwardRequest(3002, req, res);
        return;
    }

    if(method === "GET" && urlBroke === "/logout"){
        const cookie = getCookies(req);

        if(cookie && cookie.id_session){
            await pool.query(
                "DELETE FROM sessions WHERE id_session = $1",
                [cookie.id_session]
            );
        }

        res.writeHead(302, {
            "Set-Cookie": "id_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0",
            Location: "/login",
        });
        res.end();
        return;
    }

    res.writeHead(404, {"Content-Type": "text/plain"});
    res.end("Halaman tidak ditemukan");

    }catch(err){
        console.error(err);
        res.writeHead(500, { "Content-Type": "text/plain"});
        res.end("Server Internal Error!")
    }
});

function forward(req, res){
    const sendInfos = http.request({//nerima request, 
        //trs kirim ke server 1 port 3001
        port: 3001,
        //nangkep info yang direquest utk dikirim ke server 1
        method: req.method,
        path: req.url,
        headers: req.headers,
    });
    req.pipe(sendInfos);

    sendInfos.on("response", (statusInfos) => {
        res.writeHead(statusInfos.statusCode, statusInfos.headers);
        statusInfos.pipe(res);
    });

   sendInfos.on("error", (err) => {     
        console.error("forward gagal:", err.code);
   });
}

server.listen(8443, () =>{
    console.log("Server sudah berjalan di https://localhost:8443/login")
});
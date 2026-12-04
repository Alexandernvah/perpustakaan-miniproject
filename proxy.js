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

server.on("request", async (req,res) =>{
    try{
        const method = req.method;
        const urlBroke = req.url;
    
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

    }catch(err){
        console.error(err);
        res.writeHead(500, { "Content-Type": "text/plain"});
        res.end("Server Internal Error!")
    }
});

server.listen(8443, () =>{
    console.log("Server sudah berjalan di https://localhost:8443/login")
});
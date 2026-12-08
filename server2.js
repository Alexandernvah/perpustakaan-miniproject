import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";

const server = http.createServer();

server.on("request", async (req,res) =>{
    try{
        const method = req.method;
        const urlBroke = req.url;
    
    if(method === "GET" && urlBroke === "/member"){
        const filePath = path.resolve(import.meta.dirname, "public", "member.html");
        res.writeHead(200, {
            "Content-Type": "text/html",
            "Content-Encoding": "gzip",
        });
        fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
        return;
    }

    if(method === "GET" && urlBroke === "/member.css"){
        const filePath = path.resolve(import.meta.dirname, "public", "member.css");
        res.writeHead(200, {
            "Content-Type": "text/css",
            "Content-Encoding": "gzip",
        });
        fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
        return;
    }

    if(method === "GET" && urlBroke === "/assets/filosofiTeras.jpg"){
        const filePath = path.resolve(import.meta.dirname, "public", "assets", "filosofiTeras.jpg");
        res.writeHead(200, {
            "Content-Type": "image/jpeg"
        });
        fs.createReadStream(filePath).pipe(res);
        return;
    }

    if(method === "GET" && urlBroke === "/assets/seporsiMieAyam.jpg"){
        const filePath = path.resolve(import.meta.dirname, "public", "assets", "seporsiMieAyam.jpg");
        res.writeHead(200, {
            "Content-Type": "image/jpeg"
        });
        fs.createReadStream(filePath).pipe(res);
        return;
    }
    

    res.writeHead(404, {"Content-Type": "text/plain"});
    res.end("Halaman tidak ditemukan di server 2");
    }catch(err){
        console.error(err);
        res.writeHead(500, { "Content-Type": "text/plain"});
        res.end("Server Internal Error!")
    }
});

server.listen(3002, "127.0.0.1", () =>{
    console.log("Server 2 untuk member sudah berjalan di http://localhost:3002");
});
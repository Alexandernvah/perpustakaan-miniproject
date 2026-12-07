import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";

const tipeGambar = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const server = http.createServer();
server.on("request", (req, res) => {
  const method = req.method;
  const url = req.url;
  if(method === "GET" && (url === "/" || url ==="/beranda")){
    sendFile(res, "beranda.html", "text/html");
  }
  else if(method === "GET" && url === "/katalog"){
    sendFile(res, "katalog.html", "text/html");
  }
  else if (method === "GET" && url === "/beranda.css"){
    sendFile(res, "beranda.css", "text/css");
  }
  else if (method === "GET" && url === "/katalog.css"){
    sendFile(res, "katalog.css", "text/css");
  }
  
  else if (method === "GET" && /^\/assets\/katalogPictures\/[\w-][\w.-]*$/.test(url)){
    sendImage(res, url);
  }
  
  else {
    notFound(res);
  }
});

// [BARU] jawaban 404 (dipakai rute tak dikenal dan file yang tidak ada)
function notFound(res){
  if(res.headersSent){
    res.end();
    return;
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("404 Not Found");
}

// [DIUBAH] writeHead dipindah ke event "open" dan ada handler "error",
// supaya file yang tidak ada tidak membuat server mati
function sendFile(res, fileName, contentType){
    const filePath = path.resolve(import.meta.dirname, "public", fileName);
    const headers = { "Content-Type": contentType,
        "Content-Encoding": "gzip",
    };
    const stream = fs.createReadStream(filePath);
    stream.on("open", () => {
        res.writeHead(200, headers);
        stream.pipe(zlib.createGzip()).pipe(res);
    });
    stream.on("error", () => notFound(res));
}

// [BARU] gambar dikirim tanpa gzip (JPG/PNG/WebP sudah terkompresi)
function sendImage(res, url){
    const contentType = tipeGambar[path.extname(url).toLowerCase()];
    const filePath = path.resolve(import.meta.dirname, "public", "." + url);
    if(!contentType){
        notFound(res);
        return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on("open", () => {
        res.writeHead(200, { "Content-Type": contentType });
        stream.pipe(res);
    });
    stream.on("error", () => notFound(res));
}

server.listen(3001, () => console.log("server1 jalan di :3001"));

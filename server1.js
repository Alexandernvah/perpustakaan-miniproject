import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";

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
});

function sendFile(res, fileName, contentType){
    const filePath = path.resolve(import.meta.dirname, "public", fileName);
    const headers = { "Content-Type": contentType,
        "Content-Encoding": "gzip",
    };
    res.writeHead(200, headers);
    const stream = fs.createReadStream(filePath);
    stream.pipe(zlib.createGzip()).pipe(res);
}
server.listen(3001, () => console.log("server1 jalan di :3001"));
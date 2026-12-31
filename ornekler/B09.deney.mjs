for (const [method, path] of [
  ["GET", "/report?n=7"],
  ["GET", "/report?n=7x"],
  ["GET", "/report?n=7&n=5"],
  ["POST", "/report?n=7"],
  ["GET", "/other"]
]) {
  const response = await fetch("http://127.0.0.1:8090" + path, { method });
  console.log(method, path, response.status, await response.text());
}

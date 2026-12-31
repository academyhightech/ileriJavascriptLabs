console.log("başla");
setTimeout(() => console.log("zamanlayıcı"), 0);
Promise.resolve().then(() => {
  console.log("söz");
  queueMicrotask(() => console.log("iç"));
});
queueMicrotask(() => console.log("dış"));
console.log("bitir");

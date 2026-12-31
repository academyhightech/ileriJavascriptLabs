const ticket = Promise.withResolvers<number>();
ticket.resolve(24 - 20);
console.log(await ticket.promise);

export {};

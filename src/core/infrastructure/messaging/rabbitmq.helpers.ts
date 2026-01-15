
export const maskRabbitMQUrl = (url: string): string => {
  return url.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@");
};


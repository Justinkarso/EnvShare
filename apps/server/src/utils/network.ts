import os from 'os';

export function getLocalIP(): string {
  const interfaces = os.networkInterfaces();
  
  for (const name of Object.keys(interfaces)) {
    const nets = interfaces[name];
    if (!nets) continue;
    
    for (const net of nets) {
      if (net.internal || net.family !== 'IPv4') {
        continue;
      }
      
      if (name.startsWith('en') || name.startsWith('eth') || name === 'Wi-Fi') {
        return net.address;
      }
    }
  }

  for (const name of Object.keys(interfaces)) {
    const nets = interfaces[name];
    if (!nets) continue;
    
    for (const net of nets) {
      if (!net.internal && net.family === 'IPv4') {
        return net.address;
      }
    }
  }

  return '127.0.0.1';
}

export function getAllLocalIPs(): string[] {
  const ips: string[] = [];
  const interfaces = os.networkInterfaces();
  
  for (const nets of Object.values(interfaces)) {
    if (!nets) continue;
    
    for (const net of nets) {
      if (!net.internal && net.family === 'IPv4') {
        ips.push(net.address);
      }
    }
  }

  return ips;
}


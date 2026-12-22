/**
 * Who a request counts against: the address for IPv4, the /64 network for
 * IPv6. One IPv6 subscriber usually owns a whole /64, so counting single
 * addresses would let them take a new one for every request.
 */
export function rateLimitKey(ip) {
  if (!ip) return 'unknown';
  if (!ip.includes(':') || ip.includes('.')) return ip;

  const [head, tail] = ip.split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) {
    const end = tail ? tail.split(':') : [];
    while (groups.length + end.length < 8) groups.push('0');
    groups.push(...end);
  }
  const network = groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16));
  return `${network.join(':')}::/64`;
}

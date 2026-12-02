// Sub-Store 组合订阅的 Script Operator。保留原名中机场提供的线路和倍率说明。
const regions = [
  ['🇭🇰', '香港', 'HK', 'Hong Kong|HongKong'],
  ['🇹🇼', '台湾', 'TW', '台灣|Taiwan'],
  ['🇯🇵', '日本', 'JP', 'Japan'],
  ['🇸🇬', '新加坡', 'SG', '狮城|獅城|Singapore'],
  ['🇰🇷', '韩国', 'KR', '韓國|South Korea|Korea'],
  ['🇲🇴', '澳门', 'MO', '澳門|Macau|Macao'],
  ['🇦🇺', '澳洲', 'AU', '澳大利亚|澳大利亞|Australia'],
  ['🇺🇸', '美国', 'US|USA|LA|NY|SF', '美國|United States'],
  ['🇨🇦', '加拿大', 'CA', 'Canada'],
  ['🇬🇧', '英国', 'UK|GB', '英國|United Kingdom'],
  ['🇩🇪', '德国', 'DE', '德國|Germany'],
  ['🇫🇷', '法国', 'FR', '法國|France'],
  ['🇮🇹', '意大利', 'IT', '義大利|Italy'],
  ['🇳🇴', '挪威', 'NO', 'Norway'],
  ['🇷🇺', '俄罗斯', 'RU', '俄羅斯|Russia'],
  ['🇺🇦', '乌克兰', 'UA', '烏克蘭|Ukraine'],
  ['🇹🇷', '土耳其', 'TR', 'Turkey|Türkiye'],
  ['🇦🇪', '阿联酋', 'AE|UAE', '阿聯酋|United Arab Emirates'],
  ['🇳🇬', '尼日利亚', 'NG', '尼日利亞|Nigeria'],
  ['🇵🇭', '菲律宾', 'PH', '菲律賓|Philippines'],
  ['🇹🇭', '泰国', 'TH', '泰國|Thailand'],
  ['🇻🇳', '越南', 'VN', 'Vietnam'],
  ['🇲🇾', '马来西亚', 'MY', '馬來西亞|Malaysia'],
  ['🇮🇩', '印度尼西亚', 'ID', '印度尼西亞|印尼|Indonesia'],
  ['🇮🇳', '印度', 'IN', 'India'],
  ['🇦🇷', '阿根廷', 'AR', 'Argentina'],
  ['🇧🇷', '巴西', 'BR', 'Brazil'],
].map(([flag, region, codes, names]) => ({
  flag, region,
  names: [region, ...names.split('|')].map(name => new RegExp(
    /^[\x00-\x7f]+$/.test(name) || name === 'Türkiye'
      ? `(?<![a-z])${name.replace(/ /g, '[ _-]+')}(?![a-z])`
      : name, 'i')),
  code: new RegExp(`(?<![a-z])(?:${codes})(?![a-z])`, 'i'),
}));

function detectRegion(name) {
  const leadingFlag = name.match(/^\p{Regional_Indicator}{2}/u)?.[0];
  const flaggedRegion = regions.find(region => region.flag === leadingFlag);
  if (flaggedRegion) return flaggedRegion;

  // 有中英文全名时优先用全名。缩写只匹配独立片段。
  let best;
  for (const region of regions) {
    for (const pattern of region.names) {
      const hit = name.match(pattern)?.[0];
      if (hit && (!best || hit.length > best.hit.length)) best = { region, hit };
    }
  }
  if (best) return best.region;
  const codes = regions.map(region => ({ region, index: name.search(region.code) }))
    .filter(match => match.index !== -1)
    .sort((a, b) => a.index - b.index);
  return codes[0]?.region;
}

function operator(proxies = []) {
  const used = new Set();
  return proxies.filter(proxy => {
    const name = proxy?.name?.trim();
    return name && !/^(?:剩余流量|套餐到期|到期时间|流量剩余|自动选择|故障转移|境内使用|海外使用|过滤掉|组合机场场景|策略组|Selector|URLTest|Fallback|负载均衡)(?:\s|[：:丨|–-]|$)/i
      .test(name.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, ''));
  }).map(proxy => {
    const original = proxy.name.trim();
    const normalized = original.normalize('NFKC');
    const region = detectRegion(normalized);
    const source = proxy._subName || proxy._subDisplayName;
    const details = original.replace(/^\p{Regional_Indicator}{2}[\s|丨·-]*/u, '');
    const withoutRepeatedRegion = region && details.startsWith(region.region)
      ? details.slice(region.region.length).replace(/^[\s|丨·_-]+/u, '')
      : details;
    const prefix = region ? `${region.flag} ${region.region}-` : '';
    const base = `${prefix}${withoutRepeatedRegion || details}${source ? ` · ${source}` : ''}`;
    let name = base;
    for (let number = 2; used.has(name); number++) name = `${base} #${number}`;
    used.add(name);
    return { ...proxy, name };
  });
}

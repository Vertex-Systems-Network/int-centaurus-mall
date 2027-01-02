import json,ctypes as c,zoneinfo
def iso(k):return json.load(open('/usr/share/iso-codes/json/iso_'+k+'.json'))[k]
f=c.CDLL('libicuuc.so.76').ucurr_forLocale_76
m={}
for d in iso('3166-1'):
 k=d['alpha_2'];buf=c.create_string_buffer(16)
 assert f(('und_'+k).encode(),buf,8,c.byref(c.c_int()))==3
 m[k]=buf.raw[:6].decode('utf-16le')
l={d.get('alpha_2',d['alpha_3']):d['name'] for d in iso('639-3')}
for d in iso('639-2'):
 if 'alpha_2' in d:l[d['alpha_2']]=d['name']
for path,data in [('languages',l),('regions',m),('zones',sorted(z for z in zoneinfo.available_timezones() if not z.startswith(('posix/','right/')) and z not in ('localtime','Factory')))]:
 json.dump(data,open(path+'.json','w'),ensure_ascii=False,separators=(',',':'))

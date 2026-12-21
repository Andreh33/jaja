export type Body='golf'|'kuga'
export type Zone='front'|'rear'|'cabin'|'windows'|'skin'|'wrap'|'lens'
export type Shell= `${Body}-${Exclude<Zone,'wrap'>}`|'golf-wrap'
export type Envelope=[number,number,number,number,number,number]
// Source coordinates are those of the original Distrito showroom models.
// Clients and server use identical box colliders without server-side tessellation.
export const frameBoxes:Record<Shell,Envelope>={

 'golf-lens':[-1.001,.706,2.01,1.001,.962,2.47],
 'kuga-lens':[-1.002,.714,1.913,1.002,1.08,2.463],
 'golf-front':[-1.038,.2,1.61,1.038,1.12,2.472],
 'golf-rear':[-1.027,.2,-2.49,1.027,1.143,-1.612],
 'golf-cabin':[-1.278,1.053,-2.4,1.278,1.717,1.799],
 'golf-windows':[-.942,1.064,-2.278,.942,1.666,1.269],
 'golf-skin':[-1.059,.2,-2.15,1.059,1.162,2.148],
 'golf-wrap':[-1.049,.266,-2.078,1.049,1.43,1.047],
 'kuga-front':[-1.028,.184,1.61,1.028,1.132,2.484],
 'kuga-rear':[-1.017,.184,-2.498,1.017,1.147,-1.612],
 'kuga-cabin':[-1.269,1.078,-2.4,1.269,1.798,1.891],
 'kuga-windows':[-.952,1.075,-2.256,.952,1.646,1.202],
 'kuga-skin':[-1.048,.184,-2.15,1.048,1.167,2.148],
};

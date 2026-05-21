import React from 'react'

export default function BlockMap({ selectedBlock, onSelect }) {
const blocks = {
1:{x:684,y:112,w:60,h:44},
2:{x:749,y:41,w:96,h:115},
3:{x:850,y:126,w:44,h:30},
4:{x:850,y:160,w:74,h:91},
5:{x:749,y:160,w:96,h:91},
6:{x:648,y:160,w:96,h:91},
7:{x:548,y:137,w:95,h:115},
8:{x:447,y:151,w:96,h:100},
9:{x:346,y:151,w:96,h:100},
10:{x:277,y:181,w:64,h:70},
11:{x:244,y:256,w:97,h:91},
12:{x:346,y:256,w:96,h:91},
13:{x:447,y:256,w:96,h:91},
14:{x:548,y:256,w:95,h:91},
15:{x:648,y:256,w:96,h:91},
16:{x:749,y:256,w:96,h:91},
17:{x:850,y:256,w:98,h:91},
18:{x:850,y:351,w:103,h:91},
19:{x:749,y:351,w:96,h:91},
20:{x:648,y:351,w:96,h:91},
21:{x:548,y:351,w:95,h:91},
22:{x:447,y:351,w:96,h:91},
23:{x:346,y:351,w:96,h:91},
24:{x:241,y:351,w:100,h:91},
25:{x:261,y:446,w:80,h:91},
26:{x:346,y:446,w:96,h:91},
27:{x:447,y:446,w:96,h:91},
28:{x:548,y:446,w:95,h:91},
29:{x:648,y:446,w:96,h:91},
30:{x:749,y:446,w:96,h:91},
31:{x:850,y:446,w:40,h:91},
32:{x:850,y:542,w:26,h:71},
33:{x:749,y:542,w:96,h:91},
34:{x:648,y:542,w:96,h:91},
35:{x:548,y:542,w:95,h:91},
36:{x:447,y:542,w:96,h:91},
37:{x:346,y:542,w:96,h:91},
38:{x:301,y:542,w:40,h:80},
39:{x:453,y:638,w:90,h:47},
40:{x:548,y:638,w:96,h:47},
41:{x:649,y:638,w:95,h:91},
42:{x:748,y:638,w:89,h:42},
}

return (
<div className="flex justify-center mb-10">
    <div className="relative w-[1200px] h-[800px] rounded-lg overflow-hidden bg-black">

    {/* GAMBAR PETA */}
    <img
        src="/img/map.jpg"
        alt="Peta Blok"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none"
    />

    {/* SVG OVERLAY */}
    <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
    >
        {Object.entries(blocks).map(([id, b]) => {
        const active = String(selectedBlock) === String(id)

        return (
            <g
            key={id}
            onClick={() => onSelect(id)}
            className="cursor-pointer"
            >
            <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx="6"
                ry="6"
                fill={active ? 'rgba(255,0,0,0.25)' : 'transparent'}
                stroke={active ? 'red' : 'rgba(0,255,17,0.9)'}
                strokeWidth="2"
            />

            {/* <text
                x={b.x + b.w / 2}
                y={b.y + b.h / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#ffd700"
                fontSize="16"
                fontWeight="bold"
                pointerEvents="none"
            >
                {id}
            </text> */}
            </g>
        )
        })}
    </svg>
    </div>
</div>
)
}

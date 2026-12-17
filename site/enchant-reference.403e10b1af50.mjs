// WoWSims Forever v1.0.83, default encounters and reference gear in scripts/wowsims-reference-gear.json.
// Proc contributions use 96–128 iterations per setup, plus 512-iteration Revelation checks for Affliction, Shockadin, and Enhancement.
// Values by slot are equivalent [primary stat, armor]. Strength and Spirit uptime are recorded separately.
export const enchantReference={
 "druid-balance":{"stat":"sp","main":{"8216":[3.2,0],"8217":[32.1,0],"insight":0.221}},
 "druid-feral-bear":{"stat":"ap","chest":{},"main":{"1900":[0,0],"8721":[54.2,478.1],"strength":0.2,"insight":0.219}},
 "druid-feral-cat":{"stat":"ap","main":{"36":[6.4,0],"803":[16.6,0],"912":[7.9,0],"1898":[7.9,0],"1900":[0,0],"strength":21,"insight":0.222}},
 "hunter-bm":{"stat":"rap","main":{"8216":[24,0],"8217":[30.8,0],"insight":0.121}},
 "hunter-mm":{"stat":"rap","main":{"8216":[9.1,0],"insight":0.123}},
 "hunter-surv":{"stat":"ap","main":{"36":[8,0],"803":[58.7,0],"912":[29.5,0],"1898":[29.3,0],"1900":[0,0],"strength":42.8,"insight":0.223},"off":{"36":[6.4,0],"803":[19.7,0],"912":[10.2,0],"1898":[9.6,0],"1900":[0,0],"strength":18.6,"insight":0.223}},
 "mage-arcane":{"stat":"sp","main":{"8216":[16.2,0],"8217":[59.9,0],"insight":0.223}},
 "mage-fire":{"stat":"sp","main":{"8216":[3.5,0],"8217":[62.7,0],"insight":0.221}},
 "mage-frost":{"stat":"sp","main":{"8216":[6.4,0],"8217":[20.3,0],"insight":0.219}},
 "paladin-holy":{"stat":"healing","main":{"8216":[6.7,0],"8217":[50,0],"insight":0.219},"shield":{}},
 "paladin-prot":{"stat":"sp","chest":{},"main":{"36":[5,0],"803":[21.8,0],"912":[19,0],"1898":[13.7,264],"1900":[0,0],"8721":[10.4,1302],"strength":47.1,"insight":0.219},"shield":{"43":[7.3,0],"463":[10.4,0],"1704":[13.3,0]}},
 "paladin-ret":{"stat":"ap","main":{"36":[9.2,0],"803":[78.6,0],"912":[48.3,0],"1898":[39.5,0],"1900":[0,0],"8217":[1.9,0],"strength":52.6,"insight":0.219}},
 "paladin-shock":{"stat":"ap","main":{"36":[7.2,0],"803":[62.8,0],"912":[41.1,0],"1898":[31.7,0],"1900":[0,0],"8217":[8.1,0],"strength":43.6,"insight":0.222}},
 "priest-disc":{"stat":"healing","main":{"8216":[101.3,0],"8217":[34.5,0],"insight":0.101}},
 "priest-holy":{"stat":"healing","main":{"8216":[62.9,0],"8217":[22.1,0],"insight":0.195}},
 "priest-shadow":{"stat":"sp","main":{"8216":[1.8,0],"8217":[5.4,0],"insight":0.219}},
 "rogue-daggers":{"stat":"ap","main":{"36":[8,0],"803":[32.5,0],"912":[15.4,0],"1898":[16.4,0],"1900":[0,0],"strength":40.5,"insight":0.223},"off":{"36":[7.1,0],"803":[22.8,0],"912":[11.2,0],"1898":[11.6,0],"1900":[0,0],"strength":30.7,"insight":0.223}},
 "rogue-sub":{"stat":"ap","main":{"36":[4.8,0],"803":[31.6,0],"912":[16,0],"1898":[15.3,0],"1900":[0,0],"strength":49.9,"insight":0.223},"off":{"36":[3.8,0],"803":[14.6,0],"912":[6.9,0],"1898":[7.2,0],"1900":[0,0],"strength":24.4,"insight":0.223}},
 "rogue-swords":{"stat":"ap","main":{"36":[5.8,0],"803":[39.8,0],"912":[19.1,0],"1898":[19.6,0],"1900":[0,0],"strength":50.9,"insight":0.223},"off":{"36":[4.7,0],"803":[16.5,0],"912":[7.9,0],"1898":[8.4,0],"1900":[0,0],"strength":29.5,"insight":0.223}},
 "shaman-ele":{"stat":"sp","main":{"8217":[36.9,0],"insight":0.221},"shield":{}},
 "shaman-enh":{"stat":"ap","main":{"36":[8,0],"803":[66.6,0],"912":[33.3,0],"1898":[34.3,0],"1900":[0,0],"8216":[3.9,0],"8217":[46.8,0],"strength":46.9,"insight":0.218}},
 "shaman-resto":{"stat":"healing","main":{"8216":[28.1,0],"8217":[18.7,0],"insight":0.201},"shield":{}},
 "warlock-aff":{"stat":"sp","main":{"8216":[2.1,0],"8217":[0.2,0],"insight":0.198}},
 "warlock-demo":{"stat":"sp","main":{"8217":[15.2,0],"insight":0.221}},
 "warlock-destro":{"stat":"sp","main":{"8217":[16.5,0],"insight":0.22}},
 "warrior-arms":{"stat":"ap","main":{"36":[7,0],"803":[60.7,0],"912":[29.5,0],"1898":[31.6,0],"1900":[0,0],"strength":60.4,"insight":0.222}},
 "warrior-fury":{"stat":"ap","main":{"36":[6.5,0],"803":[42.7,0],"912":[21.2,0],"1898":[21.8,0],"1900":[0,0],"strength":54,"insight":0.223},"off":{"36":[4.4,0],"803":[16.5,0],"912":[7.9,0],"1898":[7.9,0],"1900":[0,0],"strength":27.2,"insight":0.223}},
 "warrior-fury-2h":{"stat":"ap","main":{"36":[7.2,0],"803":[61.9,0],"912":[29.9,0],"1898":[31.3,0],"1900":[0,0],"strength":63.2,"insight":0.223}},
 "warrior-prot":{"stat":"ap","chest":{},"main":{"36":[4.9,0],"803":[28.8,0],"912":[14.8,0],"1898":[21.7,175.6],"1900":[0,0],"8721":[38.6,929.4],"strength":39.6,"insight":0.219},"shield":{"43":[14.6,0],"463":[21,0],"1704":[26.8,0]}}
};

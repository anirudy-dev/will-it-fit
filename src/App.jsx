import * as THREE from "three";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";

/* ─── Supabase client (disabled gracefully if env vars not set) ────────────── */
const _url = import.meta.env?.VITE_SUPABASE_URL;
const _key = import.meta.env?.VITE_SUPABASE_ANON_KEY;
const supabase = (_url && _key) ? createClient(_url, _key) : null;


/* ─── responsive hook ────────────────────────────────────────────────────── */
function useWindowWidth() {
  const [w, setW] = useState(typeof window !== "undefined" ? window.innerWidth : 1280);
  useEffect(() => {
    const handler = () => setW(window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return w;
}

/* ─── helpers ─────────────────────────────────────────────────────────────── */
const range = (s, e) => Array.from({ length: e - s + 1 }, (_, i) => s + i);
const BOX_COLORS = [
  "#3B82F6","#EF4444","#10B981","#F59E0B","#8B5CF6",
  "#EC4899","#06B6D4","#F97316","#84CC16","#6366F1",
];

/* ─── unit helpers ────────────────────────────────────────────────────────── */
const toIn   = cm  => Math.round(cm / 2.54 * 10) / 10;          // cm → inches (1dp)
const toCm   = (val, unit) => unit === "in"                      // user input → cm
  ? Math.round(+val * 2.54)
  : Math.round(+val);
const fmtDim = (cm, unit) => unit === "in" ? toIn(cm) : cm;     // cm value → display value
const unitLbl = unit => unit === "in" ? "in" : "cm";

/* ─── car database ────────────────────────────────────────────────────────── */
const CARS = {
  Acura:{ Integra:{y:[2023,2025],cargo:{l:90,w:120,h:36},type:"Sedan"},ILX:{y:[2013,2022],cargo:{l:88,w:120,h:36},type:"Sedan"},MDX:{y:[2007,2025],cargo:{l:108,w:118,h:83},type:"SUV"},RDX:{y:[2007,2025],cargo:{l:100,w:108,h:75},type:"SUV"},TLX:{y:[2021,2025],cargo:{l:95,w:130,h:38},type:"Sedan"},ZDX:{y:[2024,2025],cargo:{l:105,w:115,h:80},type:"SUV"} },
  Audi:{ A3:{y:[2006,2025],cargo:{l:85,w:110,h:38},type:"Sedan"},A4:{y:[2001,2025],cargo:{l:95,w:120,h:38},type:"Sedan"},A6:{y:[1998,2025],cargo:{l:100,w:125,h:40},type:"Sedan"},Q3:{y:[2015,2025],cargo:{l:85,w:100,h:68},type:"SUV"},Q4:{y:[2022,2025],cargo:{l:92,w:108,h:75},type:"SUV"},Q5:{y:[2009,2025],cargo:{l:95,w:108,h:75},type:"SUV"},Q7:{y:[2007,2025],cargo:{l:115,w:118,h:83},type:"SUV"},Q8:{y:[2019,2025],cargo:{l:110,w:118,h:83},type:"SUV"} },
  BMW:{ "3 Series":{y:[1994,2025],cargo:{l:95,w:122,h:38},type:"Sedan"},"5 Series":{y:[1996,2025],cargo:{l:102,w:128,h:40},type:"Sedan"},iX:{y:[2022,2025],cargo:{l:115,w:118,h:83},type:"SUV"},"iX3":{y:[2021,2025],cargo:{l:95,w:108,h:75},type:"SUV"},X1:{y:[2013,2025],cargo:{l:85,w:100,h:70},type:"SUV"},X3:{y:[2004,2025],cargo:{l:95,w:108,h:75},type:"SUV"},X5:{y:[2000,2025],cargo:{l:112,w:118,h:83},type:"SUV"},X7:{y:[2019,2025],cargo:{l:120,w:122,h:88},type:"SUV"} },
  Buick:{ Enclave:{y:[2008,2025],cargo:{l:115,w:120,h:85},type:"SUV"},Encore:{y:[2013,2024],cargo:{l:85,w:102,h:70},type:"SUV"},"Encore GX":{y:[2020,2025],cargo:{l:88,w:105,h:72},type:"SUV"},Envision:{y:[2016,2025],cargo:{l:95,w:108,h:75},type:"SUV"} },
  Cadillac:{ CT4:{y:[2020,2025],cargo:{l:88,w:120,h:36},type:"Sedan"},CT5:{y:[2020,2025],cargo:{l:98,w:128,h:38},type:"Sedan"},Escalade:{y:[1999,2025],cargo:{l:130,w:130,h:90},type:"SUV"},"Escalade IQ":{y:[2025,2025],cargo:{l:130,w:130,h:92},type:"SUV"},LYRIQ:{y:[2023,2025],cargo:{l:108,w:115,h:80},type:"SUV"},OPTIQ:{y:[2025,2025],cargo:{l:92,w:108,h:75},type:"SUV"},XT4:{y:[2019,2025],cargo:{l:92,w:105,h:72},type:"SUV"},XT5:{y:[2017,2025],cargo:{l:100,w:112,h:78},type:"SUV"},XT6:{y:[2020,2025],cargo:{l:108,w:115,h:83},type:"SUV"} },
  Chevrolet:{ Blazer:{y:[2019,2025],cargo:{l:98,w:108,h:75},type:"SUV"},"Blazer EV":{y:[2024,2025],cargo:{l:98,w:108,h:75},type:"SUV"},"Bolt EV":{y:[2017,2025],cargo:{l:88,w:110,h:75},type:"Hatchback"},"Bolt EUV":{y:[2022,2024],cargo:{l:90,w:110,h:75},type:"SUV"},Colorado:{y:[2004,2025],cargo:{l:155,w:132,h:50},type:"Truck"},Equinox:{y:[2005,2025],cargo:{l:97,w:108,h:78},type:"SUV"},"Equinox EV":{y:[2024,2025],cargo:{l:97,w:108,h:78},type:"SUV"},Malibu:{y:[2004,2024],cargo:{l:90,w:128,h:36},type:"Sedan"},"Silverado 1500":{y:[2000,2025],cargo:{l:198,w:163,h:56},type:"Truck"},"Silverado EV":{y:[2024,2025],cargo:{l:180,w:163,h:56},type:"Truck"},Suburban:{y:[1992,2025],cargo:{l:190,w:130,h:90},type:"SUV"},Tahoe:{y:[1992,2025],cargo:{l:130,w:130,h:85},type:"SUV"},Trailblazer:{y:[2021,2025],cargo:{l:90,w:105,h:72},type:"SUV"},Traverse:{y:[2009,2025],cargo:{l:120,w:120,h:88},type:"SUV"},Trax:{y:[2013,2025],cargo:{l:85,w:102,h:70},type:"SUV"} },
  Chrysler:{ "300":{y:[2005,2023],cargo:{l:100,w:130,h:38},type:"Sedan"},Pacifica:{y:[2017,2025],cargo:{l:150,w:140,h:100},type:"Minivan"},Voyager:{y:[2020,2023],cargo:{l:145,w:138,h:98},type:"Minivan"} },
  Dodge:{ Challenger:{y:[2008,2023],cargo:{l:88,w:115,h:36},type:"Sedan"},Charger:{y:[2006,2025],cargo:{l:93,w:125,h:38},type:"Sedan"},Durango:{y:[2000,2025],cargo:{l:120,w:118,h:85},type:"SUV"},"Grand Caravan":{y:[1984,2020],cargo:{l:148,w:138,h:98},type:"Minivan"},Hornet:{y:[2023,2025],cargo:{l:95,w:108,h:75},type:"SUV"} },
  Ford:{ Bronco:{y:[2021,2025],cargo:{l:95,w:108,h:75},type:"SUV"},"Bronco Sport":{y:[2021,2025],cargo:{l:98,w:108,h:72},type:"SUV"},Edge:{y:[2007,2024],cargo:{l:100,w:110,h:78},type:"SUV"},Escape:{y:[2001,2025],cargo:{l:95,w:105,h:78},type:"SUV"},Expedition:{y:[1997,2025],cargo:{l:130,w:125,h:90},type:"SUV"},Explorer:{y:[1991,2025],cargo:{l:115,w:115,h:85},type:"SUV"},"F-150":{y:[2000,2025],cargo:{l:168,w:145,h:56},type:"Truck"},"F-150 Lightning":{y:[2022,2025],cargo:{l:168,w:145,h:56},type:"Truck"},Fusion:{y:[2006,2020],cargo:{l:88,w:128,h:35},type:"Sedan"},Maverick:{y:[2022,2025],cargo:{l:137,w:107,h:50},type:"Truck"},Mustang:{y:[1994,2025],cargo:{l:85,w:108,h:34},type:"Sedan"},"Mustang Mach-E":{y:[2021,2025],cargo:{l:100,w:108,h:80},type:"SUV"},Ranger:{y:[2019,2025],cargo:{l:155,w:130,h:50},type:"Truck"} },
  Genesis:{ G70:{y:[2019,2025],cargo:{l:88,w:118,h:36},type:"Sedan"},G80:{y:[2017,2025],cargo:{l:100,w:128,h:38},type:"Sedan"},G90:{y:[2017,2025],cargo:{l:105,w:132,h:40},type:"Sedan"},GV70:{y:[2022,2025],cargo:{l:95,w:108,h:75},type:"SUV"},GV80:{y:[2021,2025],cargo:{l:108,w:118,h:80},type:"SUV"},GV90:{y:[2025,2025],cargo:{l:120,w:122,h:88},type:"SUV"} },
  GMC:{ Acadia:{y:[2007,2025],cargo:{l:115,w:120,h:85},type:"SUV"},Canyon:{y:[2004,2025],cargo:{l:155,w:132,h:50},type:"Truck"},"Hummer EV":{y:[2022,2025],cargo:{l:137,w:127,h:56},type:"Truck"},"Hummer EV SUV":{y:[2023,2025],cargo:{l:110,w:125,h:85},type:"SUV"},"Sierra 1500":{y:[2000,2025],cargo:{l:198,w:163,h:56},type:"Truck"},Terrain:{y:[2010,2025],cargo:{l:95,w:108,h:75},type:"SUV"},Yukon:{y:[1992,2025],cargo:{l:130,w:125,h:88},type:"SUV"},"Yukon XL":{y:[1992,2025],cargo:{l:190,w:130,h:90},type:"SUV"} },
  Honda:{ Accord:{y:[1998,2025],cargo:{l:103,w:133,h:36},type:"Sedan"},Civic:{y:[2001,2025],cargo:{l:84,w:120,h:36},type:"Sedan"},"CR-V":{y:[1997,2025],cargo:{l:100,w:107,h:83},type:"SUV"},Fit:{y:[2007,2020],cargo:{l:84,w:110,h:78},type:"Hatchback"},"HR-V":{y:[2016,2025],cargo:{l:88,w:103,h:72},type:"SUV"},Odyssey:{y:[1999,2025],cargo:{l:150,w:140,h:100},type:"Minivan"},Passport:{y:[2019,2025],cargo:{l:108,w:115,h:83},type:"SUV"},Pilot:{y:[2003,2025],cargo:{l:120,w:120,h:90},type:"SUV"},Prologue:{y:[2024,2025],cargo:{l:105,w:115,h:80},type:"SUV"},Ridgeline:{y:[2006,2025],cargo:{l:127,w:150,h:48},type:"Truck"} },
  Hyundai:{ Elantra:{y:[2001,2025],cargo:{l:88,w:128,h:36},type:"Sedan"},"Ioniq 5":{y:[2022,2025],cargo:{l:100,w:108,h:80},type:"SUV"},"Ioniq 6":{y:[2023,2025],cargo:{l:95,w:125,h:38},type:"Sedan"},"Ioniq 9":{y:[2025,2025],cargo:{l:120,w:125,h:90},type:"SUV"},Kona:{y:[2018,2025],cargo:{l:85,w:102,h:68},type:"SUV"},Palisade:{y:[2020,2025],cargo:{l:120,w:120,h:88},type:"SUV"},"Santa Cruz":{y:[2022,2025],cargo:{l:122,w:107,h:42},type:"Truck"},"Santa Fe":{y:[2001,2025],cargo:{l:108,w:115,h:83},type:"SUV"},Sonata:{y:[2005,2025],cargo:{l:88,w:130,h:36},type:"Sedan"},Tucson:{y:[2005,2025],cargo:{l:95,w:108,h:75},type:"SUV"},Venue:{y:[2020,2025],cargo:{l:82,w:100,h:68},type:"SUV"} },
  Infiniti:{ Q50:{y:[2014,2025],cargo:{l:98,w:125,h:38},type:"Sedan"},QX50:{y:[2014,2025],cargo:{l:100,w:108,h:75},type:"SUV"},QX55:{y:[2022,2025],cargo:{l:90,w:108,h:68},type:"SUV"},QX60:{y:[2014,2025],cargo:{l:112,w:118,h:83},type:"SUV"},QX80:{y:[2014,2025],cargo:{l:125,w:125,h:90},type:"SUV"} },
  Jeep:{ Cherokee:{y:[2014,2024],cargo:{l:95,w:108,h:75},type:"SUV"},Compass:{y:[2007,2025],cargo:{l:90,w:105,h:72},type:"SUV"},Gladiator:{y:[2020,2025],cargo:{l:152,w:127,h:50},type:"Truck"},"Grand Cherokee":{y:[1993,2025],cargo:{l:108,w:112,h:83},type:"SUV"},"Grand Cherokee L":{y:[2022,2025],cargo:{l:120,w:115,h:85},type:"SUV"},"Grand Wagoneer":{y:[2022,2025],cargo:{l:130,w:118,h:90},type:"SUV"},Renegade:{y:[2015,2025],cargo:{l:85,w:102,h:70},type:"SUV"},Wrangler:{y:[1997,2025],cargo:{l:85,w:100,h:68},type:"SUV"} },
  Kia:{ Carnival:{y:[2022,2025],cargo:{l:150,w:140,h:100},type:"Minivan"},EV6:{y:[2022,2025],cargo:{l:100,w:108,h:75},type:"SUV"},EV9:{y:[2024,2025],cargo:{l:120,w:120,h:88},type:"SUV"},Forte:{y:[2010,2025],cargo:{l:85,w:120,h:36},type:"Sedan"},K5:{y:[2021,2025],cargo:{l:88,w:128,h:36},type:"Sedan"},Seltos:{y:[2021,2025],cargo:{l:88,w:105,h:72},type:"SUV"},Sorento:{y:[2003,2025],cargo:{l:108,w:115,h:83},type:"SUV"},Soul:{y:[2010,2025],cargo:{l:90,w:110,h:80},type:"Hatchback"},Sportage:{y:[2005,2025],cargo:{l:95,w:108,h:75},type:"SUV"},Stinger:{y:[2018,2023],cargo:{l:100,w:118,h:78},type:"Sedan"},Telluride:{y:[2020,2025],cargo:{l:120,w:120,h:88},type:"SUV"} },
  Lexus:{ ES:{y:[2007,2025],cargo:{l:98,w:128,h:38},type:"Sedan"},GX:{y:[2003,2025],cargo:{l:108,w:115,h:83},type:"SUV"},IS:{y:[2001,2025],cargo:{l:88,w:118,h:36},type:"Sedan"},LX:{y:[1998,2025],cargo:{l:125,w:125,h:88},type:"SUV"},NX:{y:[2015,2025],cargo:{l:92,w:108,h:72},type:"SUV"},RX:{y:[1999,2025],cargo:{l:100,w:112,h:75},type:"SUV"},RZ:{y:[2023,2025],cargo:{l:95,w:108,h:72},type:"SUV"},TX:{y:[2024,2025],cargo:{l:115,w:118,h:83},type:"SUV"},UX:{y:[2019,2025],cargo:{l:85,w:105,h:68},type:"SUV"} },
  Lincoln:{ Aviator:{y:[2020,2025],cargo:{l:115,w:120,h:83},type:"SUV"},Corsair:{y:[2020,2025],cargo:{l:95,w:108,h:75},type:"SUV"},Nautilus:{y:[2019,2025],cargo:{l:100,w:110,h:78},type:"SUV"},Navigator:{y:[1998,2025],cargo:{l:130,w:125,h:90},type:"SUV"} },
  Mazda:{ "CX-30":{y:[2020,2025],cargo:{l:88,w:105,h:70},type:"SUV"},"CX-5":{y:[2013,2025],cargo:{l:95,w:108,h:75},type:"SUV"},"CX-50":{y:[2023,2025],cargo:{l:98,w:110,h:75},type:"SUV"},"CX-70":{y:[2025,2025],cargo:{l:112,w:118,h:83},type:"SUV"},"CX-90":{y:[2024,2025],cargo:{l:115,w:118,h:85},type:"SUV"},Mazda3:{y:[2004,2025],cargo:{l:88,w:120,h:38},type:"Sedan"},"Mazda3 Hatchback":{y:[2004,2025],cargo:{l:90,w:108,h:72},type:"Hatchback"},Mazda6:{y:[2003,2021],cargo:{l:90,w:122,h:36},type:"Sedan"} },
  "Mercedes-Benz":{ "C-Class":{y:[2001,2025],cargo:{l:98,w:120,h:38},type:"Sedan"},"E-Class":{y:[1994,2025],cargo:{l:105,w:128,h:40},type:"Sedan"},"EQB":{y:[2022,2025],cargo:{l:90,w:108,h:72},type:"SUV"},"EQS SUV":{y:[2023,2025],cargo:{l:120,w:122,h:88},type:"SUV"},GLA:{y:[2015,2025],cargo:{l:85,w:100,h:68},type:"SUV"},GLC:{y:[2016,2025],cargo:{l:95,w:108,h:75},type:"SUV"},GLE:{y:[2016,2025],cargo:{l:112,w:118,h:83},type:"SUV"},GLB:{y:[2020,2025],cargo:{l:90,w:108,h:72},type:"SUV"},GLS:{y:[2017,2025],cargo:{l:120,w:122,h:88},type:"SUV"} },
  Mitsubishi:{ "Eclipse Cross":{y:[2018,2025],cargo:{l:88,w:105,h:72},type:"SUV"},Outlander:{y:[2003,2025],cargo:{l:108,w:115,h:80},type:"SUV"},"Outlander PHEV":{y:[2018,2025],cargo:{l:105,w:115,h:78},type:"SUV"},"Outlander Sport":{y:[2011,2025],cargo:{l:88,w:103,h:72},type:"SUV"} },
  Nissan:{ Altima:{y:[2002,2025],cargo:{l:93,w:130,h:36},type:"Sedan"},Ariya:{y:[2023,2025],cargo:{l:98,w:108,h:72},type:"SUV"},Armada:{y:[2004,2025],cargo:{l:125,w:125,h:88},type:"SUV"},Frontier:{y:[2005,2025],cargo:{l:127,w:111,h:46},type:"Truck"},Kicks:{y:[2018,2025],cargo:{l:85,w:102,h:68},type:"SUV"},Murano:{y:[2003,2025],cargo:{l:108,w:108,h:80},type:"SUV"},Pathfinder:{y:[2005,2025],cargo:{l:115,w:118,h:85},type:"SUV"},Rogue:{y:[2008,2025],cargo:{l:105,w:111,h:83},type:"SUV"},Sentra:{y:[2000,2025],cargo:{l:85,w:120,h:36},type:"Sedan"},Titan:{y:[2004,2025],cargo:{l:198,w:163,h:56},type:"Truck"},Versa:{y:[2007,2025],cargo:{l:80,w:115,h:36},type:"Sedan"} },
  Polestar:{ "Polestar 2":{y:[2021,2025],cargo:{l:95,w:115,h:72},type:"Hatchback"},"Polestar 3":{y:[2024,2025],cargo:{l:108,w:118,h:80},type:"SUV"},"Polestar 4":{y:[2025,2025],cargo:{l:100,w:115,h:75},type:"SUV"} },
  RAM:{ "1500":{y:[2002,2025],cargo:{l:168,w:145,h:56},type:"Truck"},"2500":{y:[2003,2025],cargo:{l:183,w:157,h:56},type:"Truck"},"1500 TRX":{y:[2021,2025],cargo:{l:165,w:145,h:56},type:"Truck"},"ProMaster City":{y:[2015,2024],cargo:{l:175,w:168,h:130},type:"Van"} },
  Rivian:{ R1S:{y:[2022,2025],cargo:{l:120,w:125,h:90},type:"SUV"},R1T:{y:[2021,2025],cargo:{l:137,w:130,h:54},type:"Truck"},R2:{y:[2026,2026],cargo:{l:100,w:112,h:80},type:"SUV"} },
  Subaru:{ Ascent:{y:[2019,2025],cargo:{l:120,w:120,h:88},type:"SUV"},Crosstrek:{y:[2013,2025],cargo:{l:88,w:108,h:75},type:"SUV"},Forester:{y:[1998,2025],cargo:{l:107,w:105,h:83},type:"SUV"},Impreza:{y:[2002,2025],cargo:{l:90,w:108,h:75},type:"Hatchback"},Legacy:{y:[1995,2024],cargo:{l:90,w:128,h:36},type:"Sedan"},Outback:{y:[1995,2025],cargo:{l:108,w:115,h:83},type:"SUV"},Solterra:{y:[2023,2025],cargo:{l:100,w:108,h:75},type:"SUV"} },
  Tesla:{ "Model 3":{y:[2017,2025],cargo:{l:95,w:120,h:38},type:"Sedan"},"Model S":{y:[2012,2025],cargo:{l:95,w:128,h:38},type:"Sedan"},"Model X":{y:[2015,2025],cargo:{l:120,w:120,h:90},type:"SUV"},"Model Y":{y:[2020,2025],cargo:{l:105,w:115,h:83},type:"SUV"},Cybertruck:{y:[2024,2025],cargo:{l:163,w:122,h:56},type:"Truck"} },
  Toyota:{ "4Runner":{y:[1996,2025],cargo:{l:110,w:115,h:83},type:"SUV"},bZ4X:{y:[2023,2025],cargo:{l:95,w:108,h:75},type:"SUV"},Camry:{y:[1997,2025],cargo:{l:95,w:148,h:38},type:"Sedan"},Corolla:{y:[1993,2025],cargo:{l:84,w:120,h:36},type:"Sedan"},"Corolla Cross":{y:[2022,2025],cargo:{l:88,w:105,h:72},type:"SUV"},Crown:{y:[2023,2025],cargo:{l:98,w:128,h:38},type:"Sedan"},Highlander:{y:[2001,2025],cargo:{l:115,w:125,h:85},type:"SUV"},"Land Cruiser":{y:[1998,2025],cargo:{l:120,w:120,h:88},type:"SUV"},RAV4:{y:[1996,2025],cargo:{l:105,w:111,h:83},type:"SUV"},Sequoia:{y:[2001,2025],cargo:{l:130,w:130,h:88},type:"SUV"},Sienna:{y:[1998,2025],cargo:{l:150,w:142,h:100},type:"Minivan"},Tacoma:{y:[1995,2025],cargo:{l:127,w:111,h:46},type:"Truck"},Tundra:{y:[2000,2025],cargo:{l:168,w:145,h:56},type:"Truck"},Venza:{y:[2021,2025],cargo:{l:95,w:112,h:75},type:"SUV"} },
  Volkswagen:{ Atlas:{y:[2018,2025],cargo:{l:120,w:120,h:88},type:"SUV"},"Atlas Cross Sport":{y:[2020,2025],cargo:{l:108,w:120,h:80},type:"SUV"},Golf:{y:[2000,2025],cargo:{l:95,w:108,h:75},type:"Hatchback"},"ID.4":{y:[2021,2025],cargo:{l:100,w:108,h:75},type:"SUV"},"ID.Buzz":{y:[2024,2025],cargo:{l:130,w:125,h:95},type:"Minivan"},Jetta:{y:[2000,2025],cargo:{l:85,w:108,h:36},type:"Sedan"},Taos:{y:[2022,2025],cargo:{l:88,w:105,h:72},type:"SUV"},Tiguan:{y:[2009,2025],cargo:{l:95,w:108,h:75},type:"SUV"} },
  Volvo:{ S60:{y:[2011,2025],cargo:{l:90,w:120,h:38},type:"Sedan"},V60:{y:[2015,2025],cargo:{l:100,w:112,h:72},type:"Wagon"},XC40:{y:[2019,2025],cargo:{l:88,w:105,h:72},type:"SUV"},XC60:{y:[2010,2025],cargo:{l:100,w:112,h:75},type:"SUV"},XC90:{y:[2016,2025],cargo:{l:115,w:120,h:83},type:"SUV"} },
};
Object.values(CARS).forEach(ms => Object.values(ms).forEach(m => { m.years = range(m.y[0], m.y[1]); }));

/* ─── folded-seat cargo dimensions ──────────────────────────────────────── */
// When rear seats are folded, the usable depth extends into the passenger area.
// Width and height stay the same; depth (l) increases by a car-type multiplier.
const FOLD_MULTIPLIER = { SUV:1.75, Hatchback:1.70, Minivan:1.85, Van:1.75, Wagon:1.80, Sedan:1.22, Truck:1.0 };
function getFoldedCargo(cargo, carType) {
  const mult = FOLD_MULTIPLIER[carType] ?? 1.55;
  return { ...cargo, l: Math.round(cargo.l * mult) };
}

/* ─── packing ─────────────────────────────────────────────────────────────── */
function packBoxes(inputBoxes, cargo) {
  const placed = [];
  const sorted = [...inputBoxes].sort((a,b) => b.l*b.w*b.h - a.l*a.w*a.h);
  for (const box of sorted) {
    const rots = [[box.l,box.w,box.h],[box.l,box.h,box.w],[box.w,box.l,box.h],[box.w,box.h,box.l],[box.h,box.l,box.w],[box.h,box.w,box.l]];
    let ok = false;
    const eps = [{x:0,y:0,z:0}];
    for (const p of placed) eps.push({x:p.x+p.rl,y:p.y,z:p.z},{x:p.x,y:p.y+p.rw,z:p.z},{x:p.x,y:p.y,z:p.z+p.rh});
    eps.sort((a,b) => a.z-b.z||a.y-b.y||a.x-b.x);
    outer: for (const ep of eps) {
      for (const [rl,rw,rh] of rots) {
        let z = ep.z;
        for (const p of placed) if (ep.x<p.x+p.rl&&ep.x+rl>p.x&&ep.y<p.y+p.rw&&ep.y+rw>p.y) z=Math.max(z,p.z+p.rh);
        if (ep.x+rl>cargo.l||ep.y+rw>cargo.w||z+rh>cargo.h) continue;
        if (placed.some(p=>ep.x<p.x+p.rl&&ep.x+rl>p.x&&ep.y<p.y+p.rw&&ep.y+rw>p.y&&z<p.z+p.rh&&z+rh>p.z)) continue;
        placed.push({...box,x:ep.x,y:ep.y,z,rl,rw,rh}); ok=true; break outer;
      }
    }
    if (!ok) return {fits:false,arrangement:placed,failedBox:box};
  }
  return {fits:true,arrangement:placed};
}

/* ─── canvas renderer ─────────────────────────────────────────────────────── */
function renderView(canvas, cargo, arr, view, hlId, unit="cm") {
  if (!canvas||!cargo) return;
  const ctx=canvas.getContext("2d"), W=canvas.width, H=canvas.height;
  const [dX,dY]=view==="top"?[cargo.l,cargo.w]:[cargo.w,cargo.h];
  const pad=48, sc=Math.min((W-2*pad)/dX,(H-2*pad)/dY);
  const ox=Math.floor((W-dX*sc)/2), oy=Math.floor((H-dY*sc)/2);
  ctx.clearRect(0,0,W,H); ctx.fillStyle="#F9FAFB"; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="rgba(0,0,0,0.04)"; ctx.lineWidth=1;
  for(let x=0;x<=dX;x+=10){ctx.beginPath();ctx.moveTo(ox+x*sc,oy);ctx.lineTo(ox+x*sc,oy+dY*sc);ctx.stroke();}
  for(let y=0;y<=dY;y+=10){ctx.beginPath();ctx.moveTo(ox,oy+y*sc);ctx.lineTo(ox+dX*sc,oy+y*sc);ctx.stroke();}
  ctx.fillStyle="rgba(59,130,246,0.04)"; ctx.fillRect(ox,oy,dX*sc,dY*sc);
  ctx.strokeStyle="#3B82F6"; ctx.lineWidth=2; ctx.setLineDash([8,4]);
  ctx.strokeRect(ox,oy,dX*sc,dY*sc); ctx.setLineDash([]);
  ctx.fillStyle="#6B7280"; ctx.font="bold 12px system-ui,sans-serif"; ctx.textAlign="center";
  ctx.fillText(`${fmtDim(dX,unit)} ${unitLbl(unit)}`,ox+dX*sc/2,oy-14);
  ctx.save(); ctx.translate(ox-18,oy+dY*sc/2); ctx.rotate(-Math.PI/2); ctx.fillText(`${fmtDim(dY,unit)} ${unitLbl(unit)}`,0,0); ctx.restore();
  const lbl=view==="top"?"TOP VIEW":"SIDE VIEW";
  ctx.font="bold 11px system-ui,sans-serif"; ctx.textAlign="left";
  const tw=ctx.measureText(lbl).width;
  ctx.fillStyle="rgba(59,130,246,0.1)"; ctx.fillRect(8,H-28,tw+16,20);
  ctx.fillStyle="#3B82F6"; ctx.fillText(lbl,16,H-13);
  for (const b of arr) {
    let bx,by,bw,bh;
    if(view==="top"){bx=ox+b.x*sc;by=oy+b.y*sc;bw=b.rl*sc;bh=b.rw*sc;}
    else{bx=ox+b.y*sc;by=oy+(dY-b.z-b.rh)*sc;bw=b.rw*sc;bh=b.rh*sc;}
    const hl=b.id===hlId;
    ctx.fillStyle="rgba(0,0,0,0.08)"; ctx.fillRect(bx+2,by+2,bw,bh);
    ctx.fillStyle=b.color+(hl?"33":"22"); ctx.fillRect(bx,by,bw,bh);
    const g=ctx.createLinearGradient(bx,by,bx,by+bh);
    g.addColorStop(0,"rgba(255,255,255,0.5)"); g.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=g; ctx.fillRect(bx,by,bw,bh/2);
    ctx.strokeStyle=b.color; ctx.lineWidth=hl?2.5:1.5; ctx.strokeRect(bx,by,bw,bh);
    if(bw>30&&bh>20){
      const fs=Math.max(10,Math.min(13,Math.min(bw,bh)/5));
      ctx.fillStyle=b.color; ctx.font=`bold ${fs}px system-ui,sans-serif`; ctx.textAlign="center";
      const name=(b.productName||"").substring(0,Math.floor(bw/(fs*0.55)));
      ctx.fillText(name,bx+bw/2,by+bh/2+(view==="top"&&bh>34?-5:fs/3));
      if(bh>34&&view==="top"){
        ctx.font=`${fs-2}px system-ui,sans-serif`; ctx.fillStyle=b.color+"99";
        ctx.fillText(`${fmtDim(b.rl,unit)}×${fmtDim(b.rw,unit)}×${fmtDim(b.rh,unit)}${unitLbl(unit)}`,bx+bw/2,by+bh/2+fs*1.1);
      }
    }
  }
}

/* ─── 3D car loading view ──────────────────────────────────────────────────────
   A rotatable, realistic car (SUV, wagon, hatchback, sedan, minivan, van, truck)
   with the packed boxes inside the cargo area. Labels sit in side columns with
   leader lines so they never cover the boxes.
   Cargo space: x runs from the seat back (0) to the rear opening, y is across the
   car, z is height. Scene units are cm.                                          */

const CAR_PAINTS = [["Midnight navy",0x23467a],["Arctic white",0xeceff3],["Crimson",0xa8212c],["Silver",0xa7b0bd],["Obsidian",0x16191e]];

// Body templates. 'r' in a profile = wheel radius, 'rail' = bed rail height (trucks).
const CAR_TEMPLATES = {
  SUV:{L:470,bw:185,r:35,wheels:[95,375],x1:450,up:100,floor:75,h:78,cowl:[150,100],ws:[205,160],sill:112,tailY:118,
    prof:[[0,'r'],[0,66],[8,82],[40,92],[150,100],[205,160],[452,166],[468,150],[470,60],[466,'r']],
    roof:[[205,160],[452,166]],strip:2,wins:[[null,272],[280,358],[366,440]],gate:{x:452,y:166,len:105,ang:74,glass:true}},
  Wagon:{L:480,bw:182,r:34,wheels:[95,385],x1:470,up:105,floor:72,h:68,cowl:[140,92],ws:[210,146],sill:104,tailY:110,
    prof:[[0,'r'],[0,62],[8,76],[40,84],[140,92],[210,146],[472,148],[480,100],[480,60],[476,'r']],
    roof:[[210,146],[472,148]],strip:2,wins:[[null,275],[283,360],[368,462]],gate:{x:474,y:147,len:90,ang:76,glass:true}},
  Hatchback:{L:420,bw:178,r:32,wheels:[85,335],x1:395,up:75,floor:70,h:60,cowl:[120,90],ws:[180,148],sill:100,tailY:96,
    prof:[[0,'r'],[0,64],[8,80],[40,88],[120,90],[180,148],[340,158],[412,120],[418,95],[420,60],[416,'r']],
    roof:[[180,148],[340,158],[412,120]],strip:2,wins:[[null,222],[230,300],[308,360]],gate:{x:414,y:118,len:80,ang:60,glass:true}},
  Sedan:{L:480,bw:182,r:33,wheels:[95,385],x1:468,up:100,floor:62,h:40,cowl:[150,92],ws:[200,142],sill:100,tailY:84,
    prof:[[0,'r'],[0,64],[8,80],[40,88],[150,92],[200,142],[330,144],[395,106],[480,104],[480,60],[476,'r']],
    roof:[[200,142],[330,144],[395,106]],strip:2,wins:[[null,262],[270,318],[326,350]],gate:{x:400,y:105,len:85,ang:70,glass:false},rearGlass:true},
  Minivan:{L:520,bw:190,r:36,wheels:[100,420],x1:500,up:150,floor:65,h:100,cowl:[140,96],ws:[230,176],sill:112,tailY:125,
    prof:[[0,'r'],[0,66],[8,80],[40,90],[140,96],[230,176],[505,182],[516,170],[518,60],[514,'r']],
    roof:[[230,176],[505,182]],strip:2,wins:[[null,300],[308,385],[392,498]],gate:{x:507,y:182,len:120,ang:78,glass:true}},
  Van:{L:500,bw:196,r:38,wheels:[105,395],x1:490,up:150,floor:62,h:120,cowl:[130,106],ws:[165,190],sill:130,tailY:120,
    prof:[[0,'r'],[0,70],[8,86],[40,98],[130,106],[165,190],[488,196],[500,186],[500,60],[496,'r']],
    roof:[[165,190],[488,196]],strip:2,wins:[[null,215]],gate:{x:492,y:195,len:150,ang:84,glass:false}},
  Truck:{L:540,bw:200,r:40,wheels:[110,430],x1:530,up:185,floor:80,h:52,cowl:[150,112],ws:[205,175],sill:130,tailY:100,noSeats:true,
    prof:[[0,'r'],[0,75],[10,95],[50,105],[150,112],[205,175],[330,178],[340,'rail'],[534,'rail'],[540,'rail'],[540,60],[536,'r']],
    roof:[[205,175],[330,178]],strip:2,wins:[[null,322]],gate:{x:540,y:80,len:46,ang:-3,glass:false}},
};

// Fit a template to the real cargo numbers of the selected car.
function adaptCarTemplate(tpl, cargo, foldL) {
  const dl = Math.max(-40, Math.min(140, cargo.l - tpl.up));
  const dh = Math.max(-25, Math.min(45, cargo.h - tpl.h));
  const a0 = tpl.ws[0], a1 = tpl.roof[1][0];
  const sx = x => x + dl * Math.max(0, Math.min(1, (x - a0) / (a1 - a0)));
  const rail = tpl.floor + cargo.h;
  const sy = y => y === 'r' ? 'r' : y === 'rail' ? rail : y + dh * Math.max(0, Math.min(1, (y - tpl.cowl[1]) / (tpl.ws[1] - tpl.cowl[1])));
  const bw = Math.max(tpl.bw, cargo.w + 60);
  const x1 = tpl.x1 + dl;
  const fold = foldL ? Math.min(foldL, x1 - tpl.cowl[0] - 55) : cargo.l;
  return {
    ...tpl, L: tpl.L + dl, bw, x1, up: cargo.l, fold, h: cargo.h, w: Math.min(cargo.w, bw - 60),
    wheels: [tpl.wheels[0], tpl.wheels[1] + dl * 0.4],
    prof: tpl.prof.map(p => [sx(p[0]), sy(p[1])]),
    roof: tpl.roof.map(p => [sx(p[0]), sy(p[1])]),
    ws: [tpl.ws[0], sy(tpl.ws[1])],
    wins: tpl.wins.map(w => [w[0] === null ? null : sx(w[0]), sx(w[1])]),
    gate: { ...tpl.gate, x: sx(tpl.gate.x), y: tpl.gate.y === tpl.floor ? tpl.floor : sy(tpl.gate.y) },
    tailY: tpl.tailY + dh * 0.3,
  };
}

function createCar3D(canvas, view, coEl, lnEl) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(36, 16 / 9, 5, 6000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8896ab, 0.8));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3);
  sun.position.set(320, 620, 380); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -460, right: 460, top: 460, bottom: -460, near: 100, far: 1700 });
  sun.shadow.bias = -0.0006; sun.shadow.radius = 4; scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe0f7, 0.7); fill.position.set(-300, 200, -300); scene.add(fill);
  const carG = new THREE.Group(), loadG = new THREE.Group(); scene.add(carG, loadG);

  const S = { P: null, paint: 0, xray: false, spin: true, calls: [], paintMats: [] };
  const target = new THREE.Vector3();
  const cur = { az: 0.75, pol: 1.12, rad: 560 }, goal = { az: 0.75, pol: 1.12, rad: 560 };
  const reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  if (reduce.matches) S.spin = false;

  const clear = g => { while (g.children.length) { const o = g.children.pop(); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) [].concat(n.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); } };
  const shadows = g => g.traverse(n => { if (n.isMesh && !n.userData.noShadow) { n.castShadow = true; n.receiveShadow = true; } });
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o || {}));
  const bx = (l, h, w, mat) => new THREE.Mesh(new THREE.BoxGeometry(l, h, w), mat);
  const lerpY = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); } return pts[pts.length - 1][1]; };
  const quad = (p0, p1, hw, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([p0[0], p0[1], -hw, p1[0], p1[1], -hw, p1[0], p1[1], hw, p0[0], p0[1], hw], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.userData.noShadow = true; return m; };
  const paintMat = () => { const m = new THREE.MeshPhysicalMaterial({ color: CAR_PAINTS[S.paint][1], metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }); S.paintMats.push(m); return m; };
  const applyPaint = () => S.paintMats.forEach(m => { m.color.setHex(CAR_PAINTS[S.paint][1]); m.transparent = S.xray; m.opacity = S.xray ? 0.16 : 1; m.depthWrite = !S.xray; m.needsUpdate = true; });
  const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0x0c1f35, metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });

  function wheel(R) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.LatheGeometry([[R*.58,-11],[R*.86,-12.5],[R*.97,-8],[R,-3],[R,3],[R*.97,8],[R*.86,12.5],[R*.58,11]].map(p => new THREE.Vector2(p[0], p[1])), 40).rotateX(Math.PI / 2), std(0x15171b, { roughness: 0.95 })));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R*.62, R*.62, 22, 40).rotateX(Math.PI / 2), std(0xd3dae3, { metalness: 0.9, roughness: 0.22 })));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R*.5, R*.5, 23, 40).rotateX(Math.PI / 2), std(0x20252c, { roughness: 0.6 })));
    for (let i = 0; i < 5; i++) { const sp = bx(R*.5, 5.5, 23.5, std(0xe3e8ee, { metalness: 0.9, roughness: 0.2 })); const a = i * Math.PI * 2 / 5; sp.position.set(Math.cos(a)*R*.28, Math.sin(a)*R*.28, 0); sp.rotation.z = a; g.add(sp); }
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R*.14, R*.14, 24, 20).rotateX(Math.PI / 2), std(0xaab4c0, { metalness: 0.9, roughness: 0.3 })));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R*.46, R*.46, 5, 32).rotateX(Math.PI / 2), std(0x7a828d, { metalness: 0.8, roughness: 0.4 })));
    return g;
  }

  function buildCar() {
    clear(carG); S.paintMats = [];
    const c = S.P, ox = -c.L / 2, r = c.r, bw = c.bw, hw = bw / 2;
    const prof = c.prof.map(p => [p[0], p[1] === "r" ? r : p[1]]);
    const paint = paintMat();
    const sh = new THREE.Shape(); prof.forEach((p, i) => i ? sh.lineTo(p[0] + ox, p[1]) : sh.moveTo(p[0] + ox, p[1]));
    const ar = r + 7; c.wheels.slice().reverse().forEach(wx => { sh.lineTo(wx + ox + ar, r); sh.absarc(wx + ox, r, ar, 0, Math.PI, false); });
    sh.lineTo(ox, r);
    const dxdy = (c.ws[0] - c.cowl[0]) / (c.ws[1] - c.cowl[1]), winPolys = [];
    c.wins.forEach(w => {
      const sill = c.sill; let tl, bl;
      if (w[0] === null) { const bx0 = c.cowl[0] + (sill - c.cowl[1]) * dxdy + 5; const yt = lerpY(c.roof, c.ws[0] + 6) - 9; tl = [bx0 + (yt - sill) * dxdy, yt]; bl = [bx0, sill]; }
      else { bl = [w[0], sill]; tl = [w[0], lerpY(c.roof, w[0]) - 9]; }
      const poly = [bl, [w[1], sill], [w[1], lerpY(c.roof, w[1]) - 9], tl]; winPolys.push(poly);
      const hole = new THREE.Path(); poly.forEach((p, j) => j ? hole.lineTo(p[0] + ox, p[1]) : hole.moveTo(p[0] + ox, p[1])); hole.closePath(); sh.holes.push(hole);
    });
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: false, curveSegments: 18 });
    const sa = new THREE.Mesh(sg, paint); sa.position.z = hw - 7; const sb = new THREE.Mesh(sg, paint); sb.position.z = -hw; carG.add(sa, sb);
    const gm = glassMat();
    winPolys.forEach(poly => { const s2 = new THREE.Shape(); poly.forEach((p, j) => j ? s2.lineTo(p[0] + ox, p[1]) : s2.moveTo(p[0] + ox, p[1]));
      [hw - 3.5, -hw + 3.5].forEach(z => { const m = new THREE.Mesh(new THREE.ShapeGeometry(s2), gm); m.position.z = z; m.userData.noShadow = true; carG.add(m); }); });
    let ci = 0; prof.forEach((p, i) => { if (p[0] === c.cowl[0] && p[1] === c.cowl[1]) ci = i; });
    const hs = new THREE.Shape(); hs.moveTo(ox, 2 * r + 2); prof.slice(1, ci + 1).forEach(p => hs.lineTo(p[0] + ox, Math.max(p[1], 2 * r + 2))); hs.lineTo(c.cowl[0] + ox, 2 * r + 2); hs.closePath();
    const hg = new THREE.ExtrudeGeometry(hs, { depth: bw - 14, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 3 }); hg.translate(0, 0, -(bw - 14) / 2); carG.add(new THREE.Mesh(hg, paint));
    const lf = bx(c.cowl[0] - 14, r - 6, bw - 92, std(0x14171b)); lf.position.set(c.cowl[0] / 2 + ox + 4, r + (r - 6) / 2 + 4, 0); carG.add(lf);
    const rp = c.roof.slice(0, c.strip), rs = new THREE.Shape(); rp.forEach((p, i) => i ? rs.lineTo(p[0] + ox, p[1]) : rs.moveTo(p[0] + ox, p[1]));
    rp.slice().reverse().forEach(p => rs.lineTo(p[0] + ox, p[1] - 5)); rs.closePath();
    const rg = new THREE.ExtrudeGeometry(rs, { depth: bw - 6, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.5, bevelSegments: 3 }); rg.translate(0, 0, -(bw - 6) / 2); carG.add(new THREE.Mesh(rg, paint));
    carG.add(quad([c.cowl[0] + ox, c.cowl[1]], [c.ws[0] + ox, c.ws[1] - 3], hw - 8, gm));
    if (c.rearGlass) carG.add(quad([c.roof[1][0] + ox, c.roof[1][1] - 3], [c.roof[2][0] + ox, c.roof[2][1]], hw - 8, gm));
    const fb = bx(c.L - 6 - c.cowl[0], c.floor - 3 - 45, bw - 18, std(0x2b3038)); fb.position.set(c.cowl[0] + (c.L - 6 - c.cowl[0]) / 2 + ox, 45 + (c.floor - 3 - 45) / 2, 0); carG.add(fb);
    const dash = bx(38, c.cowl[1] - 8 - c.floor, bw - 18, std(0x1c2026, { roughness: 0.5 })); dash.position.set(c.cowl[0] + 19 + ox, c.floor + (c.cowl[1] - 8 - c.floor) / 2, 0); carG.add(dash);
    const swh = new THREE.Mesh(new THREE.TorusGeometry(15, 1.8, 10, 28), std(0x15171b)); swh.position.set(c.cowl[0] + 48 + ox, c.floor + 50, 26); swh.rotation.y = Math.PI / 2; swh.rotation.x = 0.45; carG.add(swh);
    const fbmp = bx(14, 32, bw - 4, paint); fbmp.position.set(7 + ox, r + 8, 0); carG.add(fbmp);
    const grille = bx(3, 14, bw * 0.4, std(0x0d0f12)); grille.position.set(1.5 + ox, r + 22, 0); carG.add(grille);
    const hl = std(0xf8fbff, { emissive: 0xdfeaff, emissiveIntensity: 0.8, roughness: 0.15 });
    [-1, 1].forEach(s => {
      const h = bx(4, 10, 34, hl); h.position.set(1.5 + ox, c.cowl[1] - 18, s * (hw - 28)); carG.add(h);
      const tl = bx(4, 12, 28, std(0xc41c24, { emissive: 0x8a0f16, emissiveIntensity: 0.7, roughness: 0.25 })); tl.position.set(c.L - 2 + ox, c.tailY, s * (hw - 14)); carG.add(tl);
      const mr = bx(9, 8, 11, paint); mr.position.set(c.cowl[0] + (c.sill - c.cowl[1]) * dxdy + 16 + ox, c.sill + 6, s * (hw + 8)); carG.add(mr);
    });
    const rb = bx(14, c.floor - 34, bw - 6, paint); rb.position.set(c.L - 8 + ox, 26 + (c.floor - 34) / 2, 0); carG.add(rb);
    const plate = bx(1.5, 12, 30, std(0xf2f2ee)); plate.position.set(c.L + ox, 32, 0); carG.add(plate);
    c.wheels.forEach(wx => [-1, 1].forEach(s => { const w = wheel(r); w.position.set(wx + ox, r, s * (hw - 14)); carG.add(w); }));
    const sx = Math.max(c.cowl[0] + 70, Math.min(c.cowl[0] + 100, c.x1 - c.fold - 30)), seatM = std(0x2f3743, { roughness: 0.9 });
    // front seats face forward (-x): cushion, then the backrest and headrest behind it (+x), leaning back
    [-1, 1].forEach(s => { const b = bx(50, 12, 42, seatM); b.position.set(sx + ox, c.floor + 9, s * 26); const k = bx(10, 52, 42, seatM); k.position.set(sx + 24 + ox, c.floor + 34, s * 26); k.rotation.z = -0.18; const hd = bx(7, 14, 22, seatM); hd.position.set(sx + 30 + ox, c.floor + 66, s * 26); hd.rotation.z = -0.18; if (s === -1) b.userData.pass = k.userData.pass = hd.userData.pass = true; carG.add(b, k, hd); });
    const gt = c.gate, len = gt.len, gg = new THREE.Group();
    gg.add(new THREE.Mesh(new THREE.BoxGeometry(len, 3.5, bw * 0.84).translate(len / 2, 0, 0), paint));
    if (gt.glass) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.78, bw * 0.7).rotateX(-Math.PI / 2).translate(len * 0.48, 2, 0), gm); gl.userData.noShadow = true; gg.add(gl); }
    gg.position.set(gt.x + ox, gt.y, 0); gg.rotation.z = gt.ang * Math.PI / 180; carG.add(gg);
    const gd = new THREE.Mesh(new THREE.CircleGeometry(c.L * 0.95, 72).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.32 })); gd.receiveShadow = true; gd.userData.noShadow = true; carG.add(gd);
    const gr = new THREE.GridHelper(c.L * 1.9, 19, 0x8aa0bf, 0x8aa0bf); gr.material.transparent = true; gr.material.opacity = 0.16; gr.position.y = -0.4; carG.add(gr);
    shadows(carG); applyPaint();
  }

  function cardboard() {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
    x.fillStyle = "#e9e2d4"; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) { x.fillStyle = "rgba(60,40,10," + (Math.random() * 0.07) + ")"; x.fillRect(0, Math.random() * 128, 128, 1); }
    x.fillStyle = "rgba(255,255,255,.55)"; x.fillRect(54, 0, 20, 128); x.fillStyle = "rgba(40,30,10,.30)"; x.fillRect(63, 0, 2, 128);
    const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t;
  }

  const addCall = (text, color, x, y, z) => S.calls.push({ text, color, pos: new THREE.Vector3(x, y, z) });
  function mkCalls() {
    coEl.innerHTML = "";
    S.calls.forEach(k => { const d = document.createElement("div"); d.textContent = k.text; d.style.cssText = "position:absolute;font:600 12px/1.2 system-ui,sans-serif;color:#fff;padding:5px 9px;border-radius:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 20px);pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,.25);background:" + k.color; coEl.appendChild(d); k.el = d; k.w = 0; });
  }

  // load = { mode:'up'|'fold', arr:[placed boxes], failed:box|null, unit, hlId }
  const short = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
  function setLoad(load) {
    clear(loadG); S.calls = [];
    const c = S.P, ox = -c.L / 2, fold = load.mode !== "up", extra = load.mode === "pass" ? (load.extra || 0) : 0, depth = (fold ? c.fold : c.up) + extra, x0 = c.x1 - depth, cw = c.w;
    carG.traverse(o => { if (o.userData && o.userData.pass) o.visible = load.mode !== "pass"; });
    const fmt = v => fmtDim(v, load.unit) + " " + unitLbl(load.unit);
    const vol = new THREE.Mesh(new THREE.BoxGeometry(depth, c.h, cw), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.05, depthWrite: false }));
    vol.position.set(x0 + depth / 2 + ox, c.floor + c.h / 2, 0); vol.add(new THREE.LineSegments(new THREE.EdgesGeometry(vol.geometry), new THREE.LineBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.7 }))); vol.userData.noShadow = true; loadG.add(vol);
    const flL = Math.max(c.fold, c.up) + extra, fl = bx(flL, 3, cw + 4, std(0x2a313b, { roughness: 0.95 })); fl.position.set(c.x1 - flL / 2 + ox, c.floor - 1.5, 0); loadG.add(fl);
    const seatM = std(0x2f3743, { roughness: 0.9 });
    if (!c.noSeats) {
      if (!fold) {
        const back = bx(12, 58, cw + 4, seatM); back.position.set(x0 - 6 + ox, c.floor + 29, 0); loadG.add(back);
        const cush = bx(60, 16, cw + 4, seatM); cush.position.set(x0 - 36 + ox, c.floor - 8, 0); loadG.add(cush);
        addCall("Rear seats up", "#2f3743", x0 - 6 + ox, c.floor + 58, 0);
      } else {
        const slab = bx(c.fold - c.up, 6, cw + 4, seatM); slab.position.set(c.x1 - c.up - (c.fold - c.up) / 2 + ox, c.floor + 1, 0); loadG.add(slab);
        addCall("Rear seats folded flat", "#2f3743", c.x1 - c.up - (c.fold - c.up) / 2 + ox, c.floor + 6, 0);
        if (extra) {
          const ps = bx(extra, 6, 44, seatM); ps.position.set(c.x1 - c.fold - extra / 2 + ox, c.floor + 1, -26); loadG.add(ps);
          addCall("Front passenger seat folded", "#2f3743", c.x1 - c.fold - extra / 2 + ox, c.floor + 6, -26);
        }
      }
    }
    const zr = cw / 2 + 14;
    loadG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0 + ox, c.floor + 1, zr), new THREE.Vector3(c.x1 + ox, c.floor + 1, zr)]), new THREE.LineBasicMaterial({ color: 0xf59e0b })));
    addCall((extra ? "Load length " : "Cargo depth ") + fmt(depth), "#b45309", x0 + depth / 2 + ox, c.floor + 1, zr);
    const tex = cardboard(), seen = {}, top = { y: 0 };
    const placeBox = (b, ok) => {
      const hl = b.id === load.hlId, col = new THREE.Color(ok ? b.color : "#e0723a");
      const m = bx(b.rl, b.rh, b.rw, new THREE.MeshStandardMaterial({ map: tex, color: col, roughness: 0.85, emissive: hl ? col.clone().multiplyScalar(0.22) : new THREE.Color(0) }));
      const zc = b.y + b.rw / 2 - cw / 2;
      m.position.set(x0 + b.x + b.rl / 2 + ox, c.floor + b.z + b.rh / 2, zc); if (b.rotY) m.rotation.y = b.rotY;
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: hl ? 0xffffff : (ok ? 0x2a1f0c : 0x7f1d1d) })));
      loadG.add(m); top.y = Math.max(top.y, b.z + b.rh);
      return { x: x0 + b.x + b.rl / 2 + ox, y: c.floor + b.z + b.rh, z: zc };
    };
    load.arr.forEach(b => {
      const p = placeBox(b, true), key = b.productId + "|" + b.rl + "|" + b.rw + "|" + b.rh;
      if (seen[key]) { seen[key].n++; seen[key].call.text = seen[key].base + " ×" + seen[key].n; return; }
      const base = short(b.productName || "Box", 20) + ": " + fmtDim(b.rl, load.unit) + " × " + fmtDim(b.rw, load.unit) + " × " + fmtDim(b.rh, load.unit) + " " + unitLbl(load.unit) + (b.note ? " · " + b.note : "");
      addCall(base, b.color, p.x, p.y, p.z); seen[key] = { n: 1, base, call: S.calls[S.calls.length - 1] };
    });
    if (load.failed) {
      // Show the box loaded as far as it will go (against the seats, stacked on what already fits), so the overhang is visible.
      const f = load.failed, zs = top.y, dims = [f.l, f.w, f.h];
      const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => ({ rl: dims[p[0]], rw: dims[p[1]], rh: dims[p[2]] }));
      const over = o => ({ l: Math.max(0, o.rl - depth), w: Math.max(0, o.rw - cw), h: Math.max(0, zs + o.rh - c.h) });
      const score = o => { const e = over(o); return e.l + e.w * 2 + e.h * 2; };
      const o = perms.reduce((a, b) => score(b) < score(a) ? b : a), e = over(o);
      const b = { id: "failed", x: 0, y: (cw - o.rw) / 2, z: zs, rl: o.rl, rw: o.rw, rh: o.rh };
      const p = placeBox(b, false);
      const worst = Math.max(e.l, e.w, e.h), what = worst === e.l ? "too long" : worst === e.w ? "too wide" : "too tall";
      addCall(short(f.productName || "This box", 22) + " doesn't fit: " + fmt(worst) + " " + what, "#c2410c", p.x, p.y, p.z);
    }
    const rect = [[c.x1, c.floor, -cw / 2], [c.x1, c.floor, cw / 2], [c.x1, c.floor + c.h, cw / 2], [c.x1, c.floor + c.h, -cw / 2], [c.x1, c.floor, -cw / 2]].map(v => new THREE.Vector3(v[0] + ox, v[1], v[2]));
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(rect), new THREE.LineDashedMaterial({ color: 0xdc2626, dashSize: 6, gapSize: 4 })); ln.computeLineDistances(); loadG.add(ln);
    shadows(loadG); mkCalls();
    target.set(x0 + depth / 2 + ox, c.floor + c.h / 2, 0);
  }

  const NS = "http://www.w3.org/2000/svg";
  function placeCalls() {
    const W = view.clientWidth, H = view.clientHeight, v = new THREE.Vector3(), L = [], R = [];
    while (lnEl.firstChild) lnEl.removeChild(lnEl.firstChild);
    S.calls.forEach(k => { v.copy(k.pos).project(cam); k.sx = (v.x * 0.5 + 0.5) * W; k.sy = (-v.y * 0.5 + 0.5) * H; if (!k.w && k.el) k.w = k.el.offsetWidth; (k.sx < W / 2 ? L : R).push(k); });
    if (W < 520) {
      const rows = [[], []]; S.calls.forEach(k => rows[k.sy < H / 2 ? 0 : 1].push(k));
      rows.forEach((arr, bi) => {
        arr.sort((a, b) => a.sx - b.sx);
        arr.forEach((k, i) => {
          const ly = bi === 0 ? 8 + i * 29 : H - 34 - (arr.length - 1 - i) * 29, lx = Math.max(8, Math.min(W - 8 - k.w, k.sx - k.w / 2));
          k.el.style.left = lx + "px"; k.el.style.top = ly + "px";
          const ex = Math.max(lx + 8, Math.min(lx + k.w - 8, k.sx)), ey = bi === 0 ? ly + 26 : ly;
          const ln = document.createElementNS(NS, "line"); ln.setAttribute("x1", ex); ln.setAttribute("y1", ey); ln.setAttribute("x2", k.sx); ln.setAttribute("y2", k.sy); ln.setAttribute("stroke", k.color); ln.setAttribute("stroke-width", "1.6"); lnEl.appendChild(ln);
          const dt = document.createElementNS(NS, "circle"); dt.setAttribute("cx", k.sx); dt.setAttribute("cy", k.sy); dt.setAttribute("r", "4"); dt.setAttribute("fill", k.color); dt.setAttribute("stroke", "#fff"); dt.setAttribute("stroke-width", "1.6"); lnEl.appendChild(dt);
        });
      });
      return;
    }
    [[L, 0], [R, 1]].forEach(g => {
      const arr = g[0], right = g[1]; arr.sort((a, b) => a.sy - b.sy);
      let y = 10; arr.forEach(k => { y = Math.max(y, Math.min(k.sy - 12, H - 34)); k.ly = y; y += 32; });
      for (let i = arr.length - 2; i >= 0; i--) if (arr[i].ly > arr[i + 1].ly - 32) arr[i].ly = arr[i + 1].ly - 32;
      arr.forEach(k => {
        const lx = right ? W - 10 - k.w : 10; k.el.style.left = lx + "px"; k.el.style.top = k.ly + "px";
        const ex = right ? lx : lx + k.w, ey = k.ly + 13;
        const ln = document.createElementNS(NS, "line"); ln.setAttribute("x1", ex); ln.setAttribute("y1", ey); ln.setAttribute("x2", k.sx); ln.setAttribute("y2", k.sy); ln.setAttribute("stroke", k.color); ln.setAttribute("stroke-width", "1.6"); lnEl.appendChild(ln);
        const dt = document.createElementNS(NS, "circle"); dt.setAttribute("cx", k.sx); dt.setAttribute("cy", k.sy); dt.setAttribute("r", "4"); dt.setAttribute("fill", k.color); dt.setAttribute("stroke", "#fff"); dt.setAttribute("stroke-width", "1.6"); lnEl.appendChild(dt);
      });
    });
  }

  let drag = null, raf = 0, dead = false;
  const lim = f => { const c = S.P; return c ? c.L * f : 500 * f; };
  const onDown = e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); S.spin = false; api.onSpin && api.onSpin(false); };
  const onMove = e => { if (!drag) return; goal.az -= (e.clientX - drag.x) * 0.007; goal.pol = Math.min(1.55, Math.max(0.05, goal.pol - (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY }; };
  const onUp = () => { drag = null; };
  const onWheel = e => { e.preventDefault(); goal.rad = Math.min(lim(2.2), Math.max(lim(0.45), goal.rad * (1 + e.deltaY * 0.001))); };
  const onKey = e => {
    const k = e.key; let h = true;
    if (k === "ArrowLeft") goal.az += 0.12; else if (k === "ArrowRight") goal.az -= 0.12; else if (k === "ArrowUp") goal.pol = Math.max(0.05, goal.pol - 0.1); else if (k === "ArrowDown") goal.pol = Math.min(1.55, goal.pol + 0.1);
    else if (k === "+" || k === "=") goal.rad = Math.max(lim(0.45), goal.rad * 0.9); else if (k === "-") goal.rad = Math.min(lim(2.2), goal.rad * 1.1); else h = false;
    if (h) { e.preventDefault(); S.spin = false; api.onSpin && api.onSpin(false); }
  };
  canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false }); canvas.addEventListener("keydown", onKey);
  const resize = () => { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null; if (ro) ro.observe(view);
  function tick() {
    if (dead) return;
    if (S.spin && !reduce.matches) goal.az += 0.0032;
    const k = reduce.matches ? 1 : 0.14;
    cur.az += (goal.az - cur.az) * k; cur.pol += (goal.pol - cur.pol) * k; cur.rad += (goal.rad - cur.rad) * k;
    const af = Math.max(1, (16 / 9) / cam.aspect), rr = cur.rad * af;
    cam.position.set(target.x + rr * Math.sin(cur.pol) * Math.cos(cur.az), target.y + rr * Math.cos(cur.pol), target.z + rr * Math.sin(cur.pol) * Math.sin(cur.az));
    cam.lookAt(target.x * 0.6, target.y * 0.8, 0);
    renderer.render(scene, cam); placeCalls(); raf = requestAnimationFrame(tick);
  }
  resize(); tick();

  const api = {
    onSpin: null,
    setCar(carType, cargo, foldL) {
      const tpl = CAR_TEMPLATES[carType] || CAR_TEMPLATES.SUV;
      S.P = adaptCarTemplate(tpl, cargo, carType === "Truck" ? 0 : foldL);
      buildCar(); goal.rad = cur.rad = S.P.L * 1.15;
    },
    setPaint(i) { S.paint = i; applyPaint(); },
    setXray(v) { S.xray = v; applyPaint(); },
    setSpin(v) { S.spin = v; },
    setLoad,
    setView(n) {
      S.spin = false; const r = S.P.L * 1.15;
      const P = { "3d": [0.75, 1.12, r], side: [Math.PI / 2, Math.PI / 2, r * 1.05], rear: [0, 1.38, r * 0.8], top: [Math.PI / 2, 0.06, r * 1.05] }[n];
      goal.az = P[0]; goal.pol = P[1]; goal.rad = P[2];
    },
    dispose() {
      dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel); canvas.removeEventListener("keydown", onKey);
      clear(carG); clear(loadG); renderer.dispose();
    },
  };
  return api;
}


// "Other ways to make it fit": tested for the box that doesn't fit, against the seats-folded cargo area.
const PASS_W = 55; // usable width (cm) of the folded front passenger seat strip
function computeAlts(boxes, cargo, carType, passOn, passExtra) {
  const truck = carType === "Truck", base = truck ? cargo : getFoldedCargo(cargo, carType), full = packBoxes(boxes, base);
  if (full.fits || !full.failedBox) return null;
  const f = full.failedBox, d = [f.l, f.w, f.h];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => ({ rl: d[p[0]], rw: d[p[1]], rh: d[p[2]] }));
  const flat = perms.filter(o => o.rw <= base.w && o.rh <= base.h);
  if (!flat.length) return null;
  const miss = Math.min(...flat.map(o => o.rl - base.l)), out = { f, base, miss, angle: null, pass: null, truck };
  flat.forEach(o => {
    for (let g = 1; g <= 89; g++) {
      const t = g * Math.PI / 180, cs = Math.cos(t), sn = Math.sin(t);
      if (o.rl * cs + o.rw * sn <= base.l && o.rl * sn + o.rw * cs <= base.w) { if (!out.angle || g < out.angle.deg) out.angle = { deg: g, o }; break; }
    }
  });
  if (passOn && !truck) {
    const c = perms.filter(o => o.rw <= PASS_W && o.rh <= base.h && o.rl <= base.l + passExtra).sort((a, b) => a.rw - b.rw)[0];
    if (!c) out.pass = { ok: false };
    else {
      const others = boxes.filter(b => b.id !== f.id), r = others.length ? packBoxes(others, { l: base.l, w: base.w - c.rw, h: base.h }) : { fits: true, arrangement: [] };
      out.pass = { ok: true, o: c, othersFit: r.fits, others: r.fits ? r.arrangement.map(b => ({ ...b, y: b.y + c.rw })) : [] };
    }
  }
  return out;
}

function Car3DView({ cargo, carType, boxes, unit, hlId, preferFold }) {
  const [narrow, setNarrow] = useState(false);
  const cvRef = useRef(null), viewRef = useRef(null), coRef = useRef(null), lnRef = useRef(null), engRef = useRef(null);
  useEffect(() => {
    const el = viewRef.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setNarrow(el.clientWidth < 520)); ro.observe(el); return () => ro.disconnect();
  }, []);
  const canFold = carType !== "Truck";
  const foldedCargo = useMemo(() => getFoldedCargo(cargo, carType), [cargo, carType]);
  const packs = useMemo(() => ({ up: packBoxes(boxes, cargo), fold: canFold ? packBoxes(boxes, foldedCargo) : null }), [boxes, cargo, foldedCargo, canFold]);
  const [passOn, setPassOn] = useState(false), [passExtra, setPassExtra] = useState(85);
  const alts = useMemo(() => computeAlts(boxes, cargo, carType, passOn, passExtra), [boxes, cargo, carType, passOn, passExtra]);
  const [mode, setMode] = useState(preferFold && canFold ? "fold" : "up");
  const [xray, setXray] = useState(false);
  const [spin, setSpin] = useState(true);
  const [paint, setPaint] = useState(0);
  const [glFail, setGlFail] = useState(false);
  useEffect(() => { setMode(preferFold && canFold ? "fold" : "up"); }, [preferFold, canFold, boxes]);
  useEffect(() => {
    try { const e = createCar3D(cvRef.current, viewRef.current, coRef.current, lnRef.current); e.onSpin = v => setSpin(v); engRef.current = e; return () => { e.dispose(); engRef.current = null; }; }
    catch (err) { setGlFail(true); }
  }, []);
  useEffect(() => { engRef.current?.setCar(carType, cargo, foldedCargo.l); }, [carType, cargo, foldedCargo, glFail]);
  useEffect(() => { engRef.current?.setPaint(paint); }, [paint]);
  useEffect(() => { engRef.current?.setXray(xray); }, [xray]);
  useEffect(() => { engRef.current?.setSpin(spin); }, [spin]);
  useEffect(() => {
    let load = null;
    if (mode === "angle" && alts?.angle) {
      const { deg, o } = alts.angle, f = alts.f, dep = alts.base.l;
      load = { mode: "angle", arr: [{ ...f, x: dep / 2 - o.rl / 2, y: alts.base.w / 2 - o.rw / 2, z: 0, rl: o.rl, rw: o.rw, rh: o.rh, rotY: deg * Math.PI / 180, note: "turned " + deg + "°" }], failed: null, unit, hlId };
    } else if (mode === "pass" && alts?.pass?.ok) {
      const { o, others, othersFit } = alts.pass, f = alts.f;
      load = { mode: "pass", extra: passExtra, arr: [...others, { ...f, x: 0, y: 0, z: 0, rl: o.rl, rw: o.rw, rh: o.rh }], failed: null, unit, hlId };
    } else {
      const m = packs[mode] ? mode : "up", p = packs[m];
      load = { mode: m, arr: p.arrangement || [], failed: p.fits ? null : p.failedBox, unit, hlId };
    }
    engRef.current?.setLoad(load);
  }, [mode, packs, alts, passExtra, unit, hlId, carType, cargo, foldedCargo, glFail]);

  const chip = (on, ok) => ({ padding: "7px 14px", borderRadius: 999, border: "1.5px solid", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", borderColor: on ? "#1E3A5F" : "#E5E7EB", background: on ? "#1E3A5F" : "#fff", color: on ? "#fff" : "#374151" });
  const ghost = on => ({ padding: "6px 12px", borderRadius: 8, border: "1.5px solid " + (on ? "#3B82F6" : "#E5E7EB"), background: on ? "#EFF6FF" : "#fff", color: on ? "#2563EB" : "#6B7280", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
  if (glFail) return <div style={{padding:16,borderRadius:10,border:"1.5px solid #E5E7EB",fontSize:13,color:"#6B7280"}}>3D view needs WebGL, which isn't available in this browser. The top and side views above show the same layout.</div>;
  return (
    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      {canFold && (
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}} role="group" aria-label="Rear seat position">
          {[["up","Seats up"],["fold","Seats folded"]].map(([k,lbl]) => (
            <button key={k} onClick={()=>setMode(k)} aria-pressed={mode===k} style={chip(mode===k)}>
              {lbl} · {packs[k]?.fits ? "fits" : "doesn't fit"}
            </button>
          ))}
        </div>
      )}
      {alts && (alts.miss <= 45 || alts.angle) && (() => {
        const fm = v => fmtDim(v, unit) + " " + unitLbl(unit), nm = (alts.f.productName || "This item");
        const row = { display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderTop: "1px solid #E5E7EB", fontSize: 13, color: "#374151", lineHeight: 1.4 };
        const pill = (on, ok) => ({ marginLeft: "auto", flexShrink: 0, padding: "4px 10px", borderRadius: 8, border: "1.5px solid " + (on ? "#1E3A5F" : "#D1D5DB"), background: on ? "#1E3A5F" : "#fff", color: on ? "#fff" : "#374151", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" });
        return (
          <div style={{ border: "1.5px solid #FDBA74", background: "#FFF7ED", borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#9A3412" }}>{alts.miss > 0 ? "Only " + fm(alts.miss) + " too long." : "Close."} Other ways to make it fit</div>
            <div style={{ fontSize: 12, color: "#9A3412", margin: "2px 0 6px" }}>Checked for "{nm.length > 40 ? nm.slice(0, 39) + "…" : nm}" on its own.</div>
            <div style={row}>
              <div>{alts.angle ? <><b>Turn it {alts.angle.deg}° on the floor.</b> It fits diagonally across the cargo area.</> : <><b>Angling won't help.</b> The cargo area is too narrow for this item on a diagonal.</>}</div>
              {alts.angle && <button onClick={() => setMode("angle")} aria-pressed={mode === "angle"} style={pill(mode === "angle")}>Show</button>}
            </div>
            {!alts.truck && (
              <div style={row}>
                <div style={{ minWidth: 0 }}>
                  <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                    <input type="checkbox" checked={passOn} onChange={e => { setPassOn(e.target.checked); if (!e.target.checked && mode === "pass") setMode("fold"); }}/>
                    <span><b>My front passenger seat folds flat.</b> Then only one person needs to go.</span>
                  </label>
                  {passOn && (
                    <div style={{ marginTop: 6, fontSize: 12, color: "#4B5563" }}>
                      Extra length from the folded seat:{" "}
                      <input type="number" min="0" max="150" value={Math.round(unit === "in" ? toIn(passExtra) : passExtra)} onChange={e => { const v = Number(e.target.value) || 0; setPassExtra(Math.max(0, Math.min(150, unit === "in" ? toCm(v, "in") : v))); }} style={{ width: 60, padding: "2px 6px", borderRadius: 6, border: "1.5px solid #D1D5DB", fontFamily: "inherit" }}/> {unitLbl(unit)} <span style={{ color: "#6B7280" }}>(estimate, measure yours)</span>
                      <div style={{ marginTop: 4, color: alts.pass?.ok ? "#047857" : "#B91C1C", fontWeight: 600 }}>
                        {alts.pass?.ok ? (alts.pass.othersFit ? "Fits, running over the folded seat." : "This item fits, but the other items won't fit beside it.") : "Still doesn't fit with the seat folded."}
                      </div>
                    </div>
                  )}
                </div>
                {passOn && alts.pass?.ok && <button onClick={() => setMode("pass")} aria-pressed={mode === "pass"} style={pill(mode === "pass")}>Show</button>}
              </div>
            )}
            <div style={row}><div><b>Take it apart.</b> If it ships flat-packed, check whether it breaks down into smaller boxes.</div></div>
          </div>
        );
      })()}
      <div ref={viewRef} style={{position:"relative",...(narrow ? {height:480} : {aspectRatio:"16/9",minHeight:300}),borderRadius:12,overflow:"hidden",border:"1.5px solid #E5E7EB",background:"radial-gradient(120% 90% at 50% 100%,#F8FAFD,#DCE6F3)"}}>
        <canvas ref={cvRef} tabIndex={0} aria-label="3D car with your boxes loaded. Drag or use the arrow keys to rotate, plus and minus to zoom." style={{display:"block",width:"100%",height:"100%",touchAction:"none",cursor:"grab"}}/>
        <svg ref={lnRef} aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}}/>
        <div ref={coRef} style={{position:"absolute",inset:0,pointerEvents:"none"}}/>
        {!narrow && <div style={{position:"absolute",left:12,bottom:10,fontSize:12,color:"#4A5B73",pointerEvents:"none"}}>Drag to rotate · scroll or pinch to zoom</div>}
      </div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
        {[["3d","3D"],["side","Side"],["rear","Rear"],["top","Top"]].map(([k,l]) => <button key={k} onClick={()=>{engRef.current?.setView(k);setSpin(false);}} style={ghost(false)}>{l}</button>)}
        <button onClick={()=>setXray(v=>!v)} aria-pressed={xray} style={ghost(xray)}>Body: {xray?"x-ray":"solid"}</button>
        <button onClick={()=>setSpin(v=>!v)} aria-pressed={spin} style={ghost(spin)}>Auto-rotate: {spin?"on":"off"}</button>
        <div style={{display:"flex",gap:6,alignItems:"center",marginLeft:"auto"}} role="group" aria-label="Paint colour">
          <span style={{fontSize:12,color:"#6B7280"}}>Paint</span>
          {CAR_PAINTS.map((p,i) => <button key={i} onClick={()=>setPaint(i)} aria-label={p[0]} aria-pressed={paint===i} style={{width:24,height:24,borderRadius:"50%",padding:0,cursor:"pointer",border:"2px solid #E5E7EB",outline:paint===i?"2px solid #3B82F6":"none",outlineOffset:2,background:"#"+("000000"+p[1].toString(16)).slice(-6)}}/>)}
        </div>
      </div>
    </div>
  );
}

/* ─── confetti ────────────────────────────────────────────────────────────── */
function Confetti({ active }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return;
    const c = ref.current; if (!c) return;
    c.width=window.innerWidth; c.height=window.innerHeight;
    const ctx=c.getContext("2d");
    const COLS=["#3B82F6","#EF4444","#10B981","#F59E0B","#8B5CF6","#EC4899","#06B6D4","#F97316"];
    const pts=Array.from({length:160},()=>({x:Math.random()*c.width,y:Math.random()*c.height-c.height,vx:(Math.random()-0.5)*2,vy:Math.random()*4+2,rot:Math.random()*Math.PI*2,rs:(Math.random()-0.5)*0.15,w:Math.random()*12+5,h:Math.random()*6+3,r:Math.random()*5+3,shape:Math.random()>0.4?"rect":"circle",color:COLS[Math.floor(Math.random()*COLS.length)]}));
    let raf,frame=0;
    const draw=()=>{frame++;ctx.clearRect(0,0,c.width,c.height);for(const p of pts){p.y+=p.vy;p.x+=p.vx+Math.sin(frame*0.03+p.r)*0.5;p.rot+=p.rs;const alpha=Math.max(0,1-p.y/c.height*0.9);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=alpha;ctx.fillStyle=p.color;if(p.shape==="rect")ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);else{ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();}ctx.restore();if(p.y>c.height+10){p.y=-10;p.x=Math.random()*c.width;}}raf=requestAnimationFrame(draw);};
    raf=requestAnimationFrame(draw);const t=setTimeout(()=>{cancelAnimationFrame(raf);ctx.clearRect(0,0,c.width,c.height);},5000);return()=>{cancelAnimationFrame(raf);clearTimeout(t);};
  },[active]);
  if(!active) return null;
  return <canvas ref={ref} style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:9999,width:"100vw",height:"100vh"}}/>;
}

/* ─── ui atoms ────────────────────────────────────────────────────────────── */
const Label = ({children}) => (
  <div style={{fontSize:11,fontWeight:600,letterSpacing:"0.08em",color:"#6B7280",textTransform:"uppercase",marginBottom:6}}>{children}</div>
);
const Input = (props) => (
  <input {...props} style={{width:"100%",boxSizing:"border-box",border:"1.5px solid #E5E7EB",borderRadius:8,padding:"10px 14px",fontSize:14,color:"#111827",background:"#fff",outline:"none",fontFamily:"inherit",...(props.style||{})}}/>
);
const SelectInput = ({children,...props}) => (
  <select {...props} style={{width:"100%",boxSizing:"border-box",border:"1.5px solid #E5E7EB",borderRadius:8,padding:"10px 14px",fontSize:14,color:"#111827",background:"#fff",outline:"none",fontFamily:"inherit",cursor:"pointer",appearance:"none",backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,backgroundRepeat:"no-repeat",backgroundPosition:"right 12px center",paddingRight:36}}>{children}</select>
);
const StepBadge = ({n}) => (
  <div style={{width:28,height:28,borderRadius:"50%",background:"#1E3A5F",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,flexShrink:0}}>{n}</div>
);
const Card = ({children,style={}}) => (
  <div style={{background:"#fff",border:"1.5px solid #E5E7EB",borderRadius:12,padding:"20px",boxShadow:"0 1px 3px rgba(0,0,0,0.04)",...style}}>{children}</div>
);

/* ─── empty form state ───────────────────────────────────────────────────── */
const emptyForm = () => ({ name:"", packages:[{l:"",w:"",h:""}] });

/* ─── main app ────────────────────────────────────────────────────────────── */
export default function App() {
  const [products,setProducts]         = useState([]);
  const [form,setForm]                 = useState(emptyForm());
  const [formError,setFormError]       = useState("");
  const [itemType,setItemType]         = useState("boxed"); // "boxed" | "assembled"
  const [assembledForm,setAssembledForm] = useState({name:"",l:"",w:"",h:""});
  const [assembledError,setAssembledError] = useState("");
  const [scanLoading,setScanLoading]   = useState(false);
  const [scanError,setScanError]       = useState("");
  const [scanPreview,setScanPreview]   = useState(null);
  const [make,setMake]                 = useState("");
  const [model,setModel]               = useState("");
  const [year,setYear]                 = useState("");
  const [result,setResult]             = useState(null);
  const [hlId,setHlId]                 = useState(null);
  const [dragging,setDragging]         = useState(null);
  const [activeView,setActiveView]     = useState("both");
  const [showConfetti,setShowConfetti] = useState(false);
  const [unit,setUnit]                 = useState("cm"); // "cm" | "in"
  const [autoRun,setAutoRun]             = useState(false);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const [user,setUser]                 = useState(null);
  const [authLoading,setAuthLoading]   = useState(true);
  const [showHistory,setShowHistory]   = useState(false);
  const [history,setHistory]           = useState([]);
  const [showCarsPanel,setShowCarsPanel] = useState(false);
  const [savedCars,setSavedCars]       = useState([]);
  const [saveCarChecked,setSaveCarChecked] = useState(false);
  const [carNickname,setCarNickname]   = useState("");

  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 640;

  const topRef=useRef(null),sideRef=useRef(null),boxesRef=useRef([]),arrRef=useRef([]),dragRef=useRef(null),resultRef=useRef(null);

  // ── Auth effect: listen for login/logout ────────────────────────────────────
  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (session?.user) loadUserCars(session.user);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadUserCars(session.user);
    });
    return () => subscription.unsubscribe();
  }, []);

  // ── Auth helpers ─────────────────────────────────────────────────────────
  const handleLogin = async () => {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
  };
  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null); setHistory([]); setShowHistory(false);
  };

  // ── Load/save user car ────────────────────────────────────────────────────
  // ── Load all user's saved cars and pre-fill with most recent ─────────────
  const loadUserCars = async (u) => {
    if (!supabase) return;
    const { data } = await supabase
      .from("user_cars")
      .select("id,make,model,year,nickname,updated_at")
      .eq("user_id", u.id)
      .order("updated_at", { ascending: false });
    if (data?.length) {
      setSavedCars(data);
      // Auto-fill the dropdowns with the most recently used car
      const latest = data[0];
      setMake(latest.make); setModel(latest.model); setYear(String(latest.year));
    }
  };

  // ── Save current car to garage (always a new entry unless nickname exists) ─
  const saveCarToGarage = async () => {
    if (!supabase || !user || !make || !model || !year) return;
    const nickname = carNickname.trim() || `${make} ${model}`;
    // Check if an identical car+nickname combo already exists to avoid duplicates
    const { data: existing } = await supabase
      .from("user_cars")
      .select("id")
      .eq("user_id", user.id)
      .eq("make", make)
      .eq("model", model)
      .eq("year", +year)
      .eq("nickname", nickname)
      .single();
    if (!existing) {
      await supabase.from("user_cars")
        .insert({ user_id: user.id, make, model, year: +year, nickname });
    } else {
      // Update the timestamp so it floats to the top as most recently used
      await supabase.from("user_cars")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", existing.id);
    }
    // Refresh the garage list
    await loadUserCars(user);
    setSaveCarChecked(false);
    setCarNickname("");
  };

  // ── Load a saved car into the dropdowns ───────────────────────────────────
  const selectSavedCar = (car) => {
    setMake(car.make); setModel(car.model); setYear(String(car.year));
    setResult(null); setShowCarsPanel(false);
    // Mark as most recently used
    if (supabase && user) {
      supabase.from("user_cars")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", car.id);
    }
  };

  // ── Delete a car from the garage ──────────────────────────────────────────
  const deleteSavedCar = async (carId) => {
    if (!supabase || !user) return;
    await supabase.from("user_cars").delete().eq("id", carId);
    setSavedCars(prev => prev.filter(c => c.id !== carId));
  };

  // ── Legacy wrapper used at checkFit time (silently updates timestamp) ──────
  const saveUserCar = async () => {
    if (!supabase || !user || !make || !model || !year) return;
    if (saveCarChecked) {
      await saveCarToGarage();
    } else {
      // Just update the timestamp on the matching car so it stays as default
      const match = savedCars.find(c => c.make===make && c.model===model && String(c.year)===String(year));
      if (match) {
        await supabase.from("user_cars")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", match.id);
      }
    }
  };

  // ── Save/load history ─────────────────────────────────────────────────────
  const saveToHistory = async (fitResult) => {
    if (!supabase || !user) return;
    await supabase.from("user_history").insert({
      user_id: user.id,
      product_names: products.map(p => p.name).join(", "),
      car_make: make, car_model: model, car_year: +year,
      result: fitResult,
    });
  };
  const loadHistory = async () => {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from("user_history")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(15);
    setHistory(data || []);
  };

  // ── Community product DB — coming soon ───────────────────────────────────
  // (feature deferred — will be added in a future release)

  const makes  = Object.keys(CARS).sort();
  const models = make ? Object.keys(CARS[make]).sort() : [];
  const years  = make&&model ? [...CARS[make][model].years].sort((a,b)=>b-a) : [];
  const cargo  = make&&model ? CARS[make][model].cargo : null;
  const carType= make&&model ? CARS[make][model].type  : "";
  const drawCargo = result?.fitsFolded && result.foldedCargo ? result.foldedCargo : cargo; // 2D views follow the layout that fit

  const updatePkg = (i,field,val) => setForm(f=>({...f,packages:f.packages.map((p,idx)=>idx===i?{...p,[field]:val}:p)}));
  const addPackage = () => setForm(f=>({...f,packages:[...f.packages,{l:"",w:"",h:""}]}));
  const removePkg  = i => setForm(f=>({...f,packages:f.packages.filter((_,idx)=>idx!==i)}));

  const addAssembledProduct = () => {
    setAssembledError("");
    const {name,l,w,h} = assembledForm;
    if (!name.trim()) { setAssembledError("Please enter a product name."); return; }
    if (!l||!w||!h||isNaN(+l)||isNaN(+w)||isNaN(+h)||+l<=0||+w<=0||+h<=0) { setAssembledError("All dimensions must be positive numbers."); return; }
    const color = BOX_COLORS[products.length % BOX_COLORS.length];
    setProducts(prev=>[...prev,{id:Date.now(),name:name.trim(),boxes:[{l:toCm(l,unit),w:toCm(w,unit),h:toCm(h,unit)}],color,assembled:true}]);
    setAssembledForm({name:"",l:"",w:"",h:""});
    setResult(null);
  };

  const scanScreenshot = async (file) => {
    if (!file || !file.type.startsWith("image/")) { setScanError("Please upload an image file."); return; }
    setScanLoading(true); setScanError(""); setScanPreview(URL.createObjectURL(file));

    // Convert image to base64
    const base64 = await new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result.split(",")[1]);
      reader.onerror = rej;
      reader.readAsDataURL(file);
    });

    try {
      const resp = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 1024,
          messages: [{
            role: "user",
            content: [
              {
                type: "image",
                source: { type: "base64", media_type: file.type, data: base64 },
              },
              {
                type: "text",
                text: `You are extracting packaging box dimensions from a product page screenshot.

Look at the screenshot and find any dimensions that describe the SHIPPING BOX or PACKAGE — the physical measurements of the box the product arrives in.

Common labels to look for:
- Width / Height / Length / Depth (when shown alongside "Package(s)" count or weight)
- "Package dimensions", "Box dimensions", "Shipping dimensions"
- "Package 1", "Package 2" etc (multiple box types)
- Any table or list of dimensions near a "Package(s):" or "Weight:" field

CRITICAL RULE — Package(s) count is a QUANTITY MULTIPLIER:
When you see a "Package(s): N" field next to a set of dimensions, you MUST include exactly N copies of that box in the boxes array. Do NOT include just 1 entry — include N entries with identical dimensions.

Example: A product page shows:
  Frame — Width: 52cm, Height: 5cm, Length: 69cm, Package(s): 1
  Wire basket — Width: 21cm, Height: 14cm, Length: 50cm, Package(s): 4
Correct output: 5 box entries — 1 copy of the Frame box, then 4 copies of the Wire basket box.
Wrong output: 2 box entries (one per component) — this IGNORES the Package(s) count.

If a "This product comes as X packages" summary is visible, the total number of entries in your boxes array MUST equal X.

Dimension mapping:
- l = Length (the longest dimension)
- w = Width
- h = Height
- Convert inches to centimetres (× 2.54, round to nearest integer)
- Round all values to the nearest integer

Also extract the product name if visible. If not visible, use an empty string.

Return ONLY valid JSON, no markdown, no explanation:
{"name":"Product Name","boxes":[{"l":86,"w":37,"h":21},{"l":86,"w":37,"h":21}]}

If there are truly no dimensions visible, return:
{"error":"No dimensions visible in screenshot"}`,
              },
            ],
          }],
        }),
      });

      if (!resp.ok) throw new Error(`API error ${resp.status}`);
      const data = await resp.json();
      const raw = data.content.filter(c => c.type === "text").map(c => c.text).join("");
      const stripped = raw.replace(/```(?:json)?\s*/gi,"").replace(/```/g,"").trim();
      let json;
      try { json = JSON.parse(stripped); }
      catch { const m = stripped.match(/\{[\s\S]*\}/); if (m) json = JSON.parse(m[0]); else throw new Error("Could not parse response"); }

      if (json.error) throw new Error(json.error);
      if (!json.boxes?.length) throw new Error("No packaging dimensions found in this screenshot");

      // Auto-fill the form — convert to current unit for display
      setForm({
        name: json.name || "",
        packages: json.boxes.map(b => ({
          l: unit === "in" ? String(toIn(b.l)) : String(b.l),
          w: unit === "in" ? String(toIn(b.w)) : String(b.w),
          h: unit === "in" ? String(toIn(b.h)) : String(b.h),
        })),
      });
      setScanError("");
    } catch (err) {
      setScanError(err.message || "Could not read dimensions. Try a clearer screenshot.");
    } finally {
      setScanLoading(false);
    }
  };

  const onScanFile = (file) => scanScreenshot(file);
  const onScanDrop = (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onScanFile(f); };
  const onScanDragOver = (e) => e.preventDefault();

  const addProduct = () => {
    setFormError("");
    if (!form.name.trim()) { setFormError("Please enter a product name."); return; }
    for (let i=0;i<form.packages.length;i++) {
      const{l,w,h}=form.packages[i];
      if(!l||!w||!h||isNaN(+l)||isNaN(+w)||isNaN(+h)||+l<=0||+w<=0||+h<=0){setFormError(`Package ${i+1}: all dimensions must be positive numbers.`);return;}
    }
    const color=BOX_COLORS[products.length%BOX_COLORS.length];
    setProducts(prev=>[...prev,{id:Date.now(),name:form.name.trim(),boxes:form.packages.map(p=>({l:toCm(p.l,unit),w:toCm(p.w,unit),h:toCm(p.h,unit)})),color}]);
    setForm(emptyForm()); setResult(null);
  };

  const removeProduct = id=>{setProducts(p=>p.filter(x=>x.id!==id));setResult(null);};

  const scrollToResult = () => setTimeout(() => resultRef.current?.scrollIntoView({ behavior:"smooth", block:"start" }), 80);

  const checkFit = () => {
    if (!cargo) return;
    const ready = products.filter(p => p.boxes?.length);
    if (!ready.length) return;

    // GTM — fire when user clicks Check if it fits
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "check_fit_clicked",
      car_make: make,
      car_model: model,
      car_year: year,
      car_type: carType,
      product_count: ready.length,
    });
    const boxes = ready.flatMap(p => p.boxes.map((b,i) => ({
      ...b, id:`${p.id}-${i}`, productId:p.id, productName:p.name, color:p.color, assembled:p.assembled||false,
    })));

    boxesRef.current = boxes;

    // 1. Try normal trunk
    const normal = packBoxes(boxes, cargo);
    if (normal.fits) {
      arrRef.current = normal.arrangement;
      setResult({ fits:true, fitsFolded:false, fitsDisassembled:false, arrangement:normal.arrangement });
      window.dataLayer.push({ event:"check_fit_result", fit_result:"fits", car_make:make, car_model:model });
      saveUserCar(); saveToHistory("fits");
      setShowConfetti(false); setTimeout(()=>setShowConfetti(true), 30);
      scrollToResult();
      return;
    }

    // 2. Try with seats folded (only for car types that have foldable rear seats)
    const foldedCargo = getFoldedCargo(cargo, carType);
    const folded = (carType !== "Truck") ? packBoxes(boxes, foldedCargo) : { fits:false };
    if (folded.fits) {
      arrRef.current = folded.arrangement;
      setResult({ fits:false, fitsFolded:true, foldedCargo, arrangement:folded.arrangement, failedBox:normal.failedBox });
      window.dataLayer.push({ event:"check_fit_result", fit_result:"fits_folded", car_make:make, car_model:model });
      saveUserCar(); saveToHistory("fits_folded");
      setShowConfetti(false); setTimeout(()=>setShowConfetti(true), 30);
      scrollToResult();
      return;
    }

    // 3. Check if any assembled products could help if disassembled
    const hasAssembled = ready.some(p => p.assembled);
    let fitsDisassembled = false;
    let disassemblyNote = "";
    if (hasAssembled) {
      // Heuristic: check if the assembled item's longest dimension is the blocker.
      // If removing it from the equation allows everything else to fit, disassembly is the key suggestion.
      const assembledProducts = ready.filter(p => p.assembled);
      const nonAssembledBoxes = boxes.filter(b => !b.assembled);
      const nonAssembledFit = nonAssembledBoxes.length > 0 ? packBoxes(nonAssembledBoxes, cargo) : { fits:true };

      // Check if assembled item itself could fit if we split it differently —
      // specifically if its volume fits but shape doesn't, disassembly might help
      for (const ap of assembledProducts) {
        const b = ap.boxes[0];
        const dims = [b.l, b.w, b.h].sort((a,z)=>z-a); // largest first
        const bootDims = [cargo.l, cargo.w, cargo.h].sort((a,z)=>z-a);
        const bootFolded = [foldedCargo.l, foldedCargo.w, foldedCargo.h].sort((a,z)=>z-a);
        // If longest dimension exceeds trunk but volume could fit if broken into 2 pieces
        if (dims[0] > bootDims[0] && dims[0] <= bootFolded[0] * 1.4) {
          fitsDisassembled = true;
          disassemblyNote = `"${ap.name}" is too large assembled. Disassembling it may allow it to fit${carType!=="Truck"?" — possibly with seats folded too":""}.`;
        }
      }
      if (!fitsDisassembled && nonAssembledFit.fits) {
        fitsDisassembled = true;
        disassemblyNote = `Everything else fits, but the assembled item is too large. Try disassembling it first.`;
      }
    }

    arrRef.current = normal.arrangement;
    setResult({ fits:false, fitsFolded:false, fitsDisassembled, disassemblyNote, arrangement:normal.arrangement, failedBox:normal.failedBox });
    window.dataLayer.push({ event:"check_fit_result", fit_result: fitsDisassembled ? "fits_disassembled" : "no_fit", car_make:make, car_model:model });
    saveUserCar(); saveToHistory(fitsDisassembled ? "fits_disassembled" : "no_fit");
    setShowConfetti(false);
    scrollToResult();
  };

  const redraw=useCallback((hl=hlId)=>{
    if(!result||!drawCargo) return;
    renderView(topRef.current,drawCargo,arrRef.current,"top",hl,unit);
    renderView(sideRef.current,drawCargo,arrRef.current,"side",hl,unit);
  },[result,drawCargo,hlId,unit]);

  // Redraw when result changes
  useEffect(()=>{redraw();},[redraw]);

  // Redraw when activeView changes — canvases are unmounted/remounted by React
  // so we need a tick delay to let the new canvas element attach to the DOM first
  useEffect(()=>{
    if(!result||!drawCargo) return;
    const t = setTimeout(()=>redraw(), 0);
    return ()=>clearTimeout(t);
  },[activeView,result,drawCargo,unit]);

  const getXY=(e,canvas)=>{
    const r=canvas.getBoundingClientRect(),sw=canvas.width/r.width,sh=canvas.height/r.height;
    const mx=(e.clientX-r.left)*sw,my=(e.clientY-r.top)*sh;
    const pad=48,sc=Math.min((canvas.width-2*pad)/drawCargo.l,(canvas.height-2*pad)/drawCargo.w);
    const ox=(canvas.width-drawCargo.l*sc)/2,oy=(canvas.height-drawCargo.w*sc)/2;
    return{cx:(mx-ox)/sc,cy:(my-oy)/sc};
  };
  const onMD=useCallback(e=>{
    if(!result||!drawCargo) return;
    const{cx,cy}=getXY(e,topRef.current);
    for(let i=arrRef.current.length-1;i>=0;i--){const b=arrRef.current[i];if(cx>=b.x&&cx<=b.x+b.rl&&cy>=b.y&&cy<=b.y+b.rw){dragRef.current={idx:i,offX:cx-b.x,offY:cy-b.y};setDragging(i);setHlId(b.id);break;}}
  },[result,drawCargo]);
  const onMM=useCallback(e=>{
    if(!dragRef.current||!drawCargo) return;
    const{cx,cy}=getXY(e,topRef.current),{idx,offX,offY}=dragRef.current,b=arrRef.current[idx];
    arrRef.current=arrRef.current.map((box,i)=>i===idx?{...box,x:Math.max(0,Math.min(drawCargo.l-b.rl,cx-offX)),y:Math.max(0,Math.min(drawCargo.w-b.rw,cy-offY))}:box);
    redraw(b.id);
  },[drawCargo,redraw]);
  const onMU=useCallback(()=>{dragRef.current=null;setDragging(null);},[]);
  const onTS=useCallback(e=>{e.preventDefault();onMD({clientX:e.touches[0].clientX,clientY:e.touches[0].clientY});},[onMD]);
  const onTM=useCallback(e=>{e.preventDefault();onMM({clientX:e.touches[0].clientX,clientY:e.touches[0].clientY});},[onMM]);

  // Deep link from the Chrome extension: ?car=Make~Model&p=Name~l.w.h,l.w.h&p=...  (cm)
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const car = (q.get("car") || "").split("~");
      const items = q.getAll("p").map((raw, i) => {
        const [name, dims] = raw.split("~");
        const boxes = (dims || "").split(",").map(d => d.split(".").map(Number)).filter(a => a.length === 3 && a.every(n => n > 0)).map(([l, w, h]) => ({ l, w, h }));
        return boxes.length ? { id: Date.now() + i, name: (name || "Product").slice(0, 80), boxes, color: BOX_COLORS[i % BOX_COLORS.length] } : null;
      }).filter(Boolean);
      if (!items.length) return;
      if (car[0] && car[1] && CARS[car[0]] && CARS[car[0]][car[1]]) { setMake(car[0]); setModel(car[1]); }
      setProducts(items);
      setAutoRun(true);
      window.history.replaceState({}, "", window.location.pathname);
    } catch (e) {}
  }, []);
  useEffect(() => {
    if (autoRun && cargo && products.length) { setAutoRun(false); checkFit(); }
  }, [autoRun, cargo, products]);

  const canCheck=cargo&&products.length>0;
  const canAdd=form.name.trim()&&form.packages.every(p=>p.l&&p.w&&p.h);
  const canAddAssembled=assembledForm.name.trim()&&assembledForm.l&&assembledForm.w&&assembledForm.h;

  return (
    <div style={{fontFamily:"system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",background:"#F3F4F6",minHeight:"100vh",color:"#111827"}}>
      <Confetti active={showConfetti}/>

      <nav style={{background:"#fff",borderBottom:"1px solid #E5E7EB",padding:"0 24px",display:"flex",alignItems:"center",height:56,gap:12}}>
        <div style={{width:32,height:32,borderRadius:8,background:"#1E3A5F",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          </svg>
        </div>
        <span style={{fontWeight:700,fontSize:16,color:"#111827"}}>Will it <span style={{color:"#3B82F6"}}>Fit?</span></span>
        {!isMobile&&<span style={{background:"#FEF9C3",color:"#854D0E",fontWeight:600,fontSize:12,padding:"3px 10px",borderRadius:99,border:"1px solid #FDE68A"}}>Trunk Space Checker · 🇨🇦 🇺🇸 Only</span>}

        {/* ── Auth button (right-aligned) ── */}
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8}}>
          {!authLoading && (
            user ? (
              <>
                <button onClick={()=>{setShowHistory(true);loadHistory();}}
                  style={{background:"#EFF6FF",color:"#2563EB",border:"1.5px solid #BFDBFE",borderRadius:8,
                    padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:5}}>
                  📋 {isMobile?"":"History"}
                </button>
                <button onClick={()=>{setShowCarsPanel(true);loadUserCars(user);}}
                  style={{background:"#F0FDF4",color:"#15803D",border:"1.5px solid #BBF7D0",borderRadius:8,
                    padding:"5px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:5}}>
                  🚗 {isMobile?"":"My Cars"}
                </button>
                <div style={{display:"flex",alignItems:"center",gap:6,padding:"4px 10px",borderRadius:8,
                  background:"#F9FAFB",border:"1.5px solid #E5E7EB",cursor:"pointer"}}
                  onClick={handleLogout} title="Sign out">
                  {user.user_metadata?.avatar_url
                    ? <img src={user.user_metadata.avatar_url} alt="" style={{width:22,height:22,borderRadius:"50%"}}/>
                    : <div style={{width:22,height:22,borderRadius:"50%",background:"#1E3A5F",color:"#fff",fontSize:11,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>
                        {(user.user_metadata?.name||user.email||"?")[0].toUpperCase()}
                      </div>
                  }
                  {!isMobile&&<span style={{fontSize:12,color:"#374151",fontWeight:500,maxWidth:100,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                    {user.user_metadata?.name || user.email?.split("@")[0]}
                  </span>}
                  <span style={{fontSize:10,color:"#9CA3AF"}}>✕</span>
                </div>
              </>
            ) : (
              <button onClick={handleLogin} disabled={!supabase}
                title={!supabase ? "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable login" : ""}
                style={{background:"#fff",color:supabase?"#374151":"#9CA3AF",
                  border:`1.5px solid ${supabase?"#E5E7EB":"#F3F4F6"}`,borderRadius:8,
                  padding:"6px 12px",fontSize:12,fontWeight:600,
                  cursor:supabase?"pointer":"not-allowed",fontFamily:"inherit",
                  display:"flex",alignItems:"center",gap:6,opacity:supabase?1:0.6}}>
                <svg width="14" height="14" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                {isMobile ? "Sign in" : "Sign in with Google"}
              </button>
            )
          )}
        </div>
      </nav>

      {/* ── Page wrapper ── */}
      <div style={{maxWidth:1280,margin:"0 auto",padding:isMobile?"16px":"40px 24px 24px",display:"flex",flexDirection:"column",gap:isMobile?16:24}}>

        {/* ── Header — full width ── */}
        <div>
          <h1 style={{fontSize:isMobile?22:32,fontWeight:800,color:"#111827",lineHeight:1.2,margin:"0 0 8px"}}>Don't guess at the warehouse.</h1>

          <p style={{fontSize:12,color:"#92400E",margin:"0 0 16px",lineHeight:1.6,background:"#FFFBEB",border:"1px solid #FDE68A",borderLeft:"3px solid #F59E0B",borderRadius:"0 6px 6px 0",padding:"8px 12px",display:"flex",gap:8,alignItems:"flex-start"}}>
            <span style={{flexShrink:0,fontSize:14}}>⚠️</span>
            <span>This tool provides the best approximation, there could be cases where the product might not fit. <strong>Currently available for Canada and the US only</strong> — international car models coming soon.</span>
          </p>

          <p style={{fontSize:isMobile?13:15,color:"#6B7280",margin:0,lineHeight:1.6}}>
            Screenshot the packaging section of any product page — from <strong>IKEA</strong>, <strong>Home Depot</strong>, <strong>Canadian Tire</strong> and more — and we'll read the dimensions automatically.
          </p>
        </div>

        {/* ── 2-col middle: Products (left) | Car (right) ── */}
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"minmax(0,1fr) minmax(0,1fr)",gap:isMobile?16:24,alignItems:"start"}}>

          {/* ── Products card ── */}
          <Card>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
              <StepBadge n={1}/>
              <span style={{fontWeight:700,fontSize:16}}>Your Products</span>
            </div>

            {/* ── Item type toggle ── */}
            <div style={{marginBottom:16}}>
              <Label>Is the item new in its box, or already assembled?</Label>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                {[["boxed","📦 New / In box"],["assembled","🔧 Already assembled"]].map(([val,label])=>(
                  <button key={val} onClick={()=>{setItemType(val);setFormError("");setAssembledError("");}}
                    style={{padding:"10px 8px",borderRadius:8,border:`1.5px solid ${itemType===val?"#3B82F6":"#E5E7EB"}`,
                      background:itemType===val?"#EFF6FF":"#fff",color:itemType===val?"#1D4ED8":"#6B7280",
                      fontWeight:600,fontSize:isMobile?12:13,cursor:"pointer",fontFamily:"inherit",transition:"all 0.15s",textAlign:"center"}}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Assembled item form ── */}
            {itemType==="assembled"&&(
              <div style={{marginBottom:12}}>
                <div style={{background:"#F0F9FF",border:"1px solid #BAE6FD",borderRadius:8,padding:"10px 12px",fontSize:12,color:"#0369A1",marginBottom:12,lineHeight:1.5}}>
                  ℹ️ Enter the assembled dimensions of the item. The tool will also check if disassembling it would help it fit.
                </div>
                <div style={{marginBottom:10}}>
                  <Label>Product Name</Label>
                  <Input placeholder="e.g. IKEA BILLY Bookcase (assembled)"
                    value={assembledForm.name}
                    onChange={e=>setAssembledForm(f=>({...f,name:e.target.value}))}/>
                </div>
                <Label>Assembled Dimensions ({unitLbl(unit)})</Label>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:isMobile?6:8,marginBottom:8}}>
                  {[["l","LENGTH"],["w","WIDTH"],["h","HEIGHT"]].map(([field,lbl])=>(
                    <div key={field}>
                      <div style={{fontSize:10,color:"#9CA3AF",marginBottom:3,fontWeight:600,letterSpacing:"0.06em"}}>{lbl}</div>
                      <Input placeholder={field.toUpperCase()} value={assembledForm[field]}
                        onChange={e=>setAssembledForm(f=>({...f,[field]:e.target.value}))}
                        style={{padding:"9px 10px"}}/>
                    </div>
                  ))}
                </div>
                {assembledError&&<div style={{fontSize:12,color:"#EF4444",marginBottom:8}}>{assembledError}</div>}
                <button onClick={addAssembledProduct} disabled={!canAddAssembled}
                  style={{width:"100%",background:canAddAssembled?"#1E3A5F":"#F3F4F6",color:canAddAssembled?"#fff":"#9CA3AF",
                    border:"none",borderRadius:8,padding:"10px",fontSize:13,fontWeight:600,
                    cursor:canAddAssembled?"pointer":"not-allowed",fontFamily:"inherit",transition:"background 0.2s"}}>
                  + Add Assembled Item
                </button>
              </div>
            )}

            {/* ── Boxed item: screenshot + manual fields ── */}
            {itemType==="boxed"&&(<>

            {/* ── Screenshot upload zone ── */}
            <div style={{marginBottom:16}}>
              <Label>📸 Screenshot Auto-fill</Label>
              <div
                onDrop={onScanDrop}
                onDragOver={onScanDragOver}
                onClick={()=>!scanLoading&&document.getElementById("screenshotInput").click()}
                style={{
                  border:`2px dashed ${scanLoading?"#93C5FD":scanPreview?"#6EE7B7":"#D1D5DB"}`,
                  borderRadius:10,
                  padding:scanPreview?"10px":"20px 16px",
                  textAlign:"center",
                  cursor:scanLoading?"default":"pointer",
                  background:scanLoading?"#EFF6FF":scanPreview?"#F0FDF4":"#FAFAFA",
                  transition:"all 0.2s",
                  position:"relative",
                  minHeight:scanPreview?0:88,
                  display:"flex",
                  flexDirection:scanPreview?"row":"column",
                  alignItems:"center",
                  justifyContent:"center",
                  gap:10,
                }}>
                <input
                  id="screenshotInput"
                  type="file"
                  accept="image/*"
                  style={{display:"none"}}
                  onChange={e=>{ if(e.target.files[0]) onScanFile(e.target.files[0]); e.target.value=""; }}
                />
                {scanLoading ? (
                  <>
                    <div style={{width:20,height:20,border:"2.5px solid #3B82F6",borderTopColor:"transparent",borderRadius:"50%",animation:"spin 0.8s linear infinite",flexShrink:0}}/>
                    <span style={{fontSize:13,color:"#3B82F6",fontWeight:600}}>Reading dimensions…</span>
                  </>
                ) : scanPreview ? (
                  <>
                    <img src={scanPreview} alt="preview" style={{width:52,height:52,objectFit:"cover",borderRadius:6,flexShrink:0,border:"1.5px solid #D1FAE5"}}/>
                    <div style={{flex:1,textAlign:"left",minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:600,color:"#065F46",marginBottom:2}}>✓ Screenshot scanned</div>
                      <div style={{fontSize:11,color:"#6B7280"}}>Tap to replace with a different screenshot</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{fontSize:28,lineHeight:1}}>📷</div>
                    <div>
                      <div style={{fontSize:13,fontWeight:600,color:"#374151",marginBottom:2}}>
                        {isMobile ? "Tap to upload a screenshot" : "Drop a screenshot here or click to upload"}
                      </div>
                      <div style={{fontSize:11,color:"#9CA3AF"}}>
                        Screenshot the packaging section of any retailer's product page
                      </div>
                    </div>
                  </>
                )}
              </div>
              {scanError&&(
                <div style={{fontSize:12,color:"#EF4444",marginTop:6,display:"flex",gap:6,alignItems:"flex-start"}}>
                  <span style={{flexShrink:0}}>⚠️</span>
                  <span>{scanError} — you can still enter dimensions manually below.</span>
                </div>
              )}
              {/* How-to hint */}
              {!scanPreview&&!scanLoading&&(
                <div style={{fontSize:11,color:"#9CA3AF",marginTop:6,lineHeight:1.5}}>
                  💡 On IKEA or Home Depot: scroll to the "Packaging" section on the product page → screenshot it → upload here.
                </div>
              )}
            </div>

            {/* ── Divider ── */}
            <div style={{display:"flex",alignItems:"center",gap:10,margin:"4px 0 16px"}}>
              <div style={{flex:1,height:1,background:"#E5E7EB"}}/>
              <span style={{fontSize:11,color:"#9CA3AF",fontWeight:600,letterSpacing:"0.06em"}}>OR ENTER MANUALLY</span>
              <div style={{flex:1,height:1,background:"#E5E7EB"}}/>
            </div>

            {/* ── Manual fields ── */}
            <div style={{marginBottom:12}}>
              <Label>Product Name</Label>
              <Input placeholder="e.g. KALLAX Shelf Unit, Tool Cabinet…" value={form.name}
                onChange={e=>setForm(f=>({...f,name:e.target.value}))}
                onKeyDown={e=>e.key==="Enter"&&canAdd&&addProduct()}/>
            </div>

            <div style={{marginBottom:8,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
              <Label>Box Dimensions — find these on the product page under "Packaging"</Label>
              <div style={{display:"flex",flexShrink:0,border:"1.5px solid #E5E7EB",borderRadius:8,overflow:"hidden"}}>
                {["cm","in"].map(u=>(
                  <button key={u} onClick={()=>setUnit(u)}
                    style={{padding:"4px 12px",fontSize:12,fontWeight:700,border:"none",cursor:"pointer",fontFamily:"inherit",
                      background:unit===u?"#1E3A5F":"#fff",
                      color:unit===u?"#fff":"#9CA3AF",
                      transition:"all 0.15s"}}>
                    {u}
                  </button>
                ))}
              </div>
            </div>

            {form.packages.map((pkg,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr auto",gap:isMobile?6:8,marginBottom:8,alignItems:"center"}}>
                <div>
                  {i===0&&<div style={{fontSize:10,color:"#9CA3AF",marginBottom:3,fontWeight:600,letterSpacing:"0.06em"}}>LENGTH</div>}
                  <Input placeholder="L" value={pkg.l} onChange={e=>updatePkg(i,"l",e.target.value)} style={{padding:"9px 10px"}}/>
                </div>
                <div>
                  {i===0&&<div style={{fontSize:10,color:"#9CA3AF",marginBottom:3,fontWeight:600,letterSpacing:"0.06em"}}>WIDTH</div>}
                  <Input placeholder="W" value={pkg.w} onChange={e=>updatePkg(i,"w",e.target.value)} style={{padding:"9px 10px"}}/>
                </div>
                <div>
                  {i===0&&<div style={{fontSize:10,color:"#9CA3AF",marginBottom:3,fontWeight:600,letterSpacing:"0.06em"}}>HEIGHT</div>}
                  <Input placeholder="H" value={pkg.h} onChange={e=>updatePkg(i,"h",e.target.value)} style={{padding:"9px 10px"}}/>
                </div>
                <div style={{paddingTop:i===0?18:0}}>
                  {form.packages.length>1&&(
                    <button onClick={()=>removePkg(i)} style={{background:"none",border:"1.5px solid #E5E7EB",borderRadius:6,color:"#9CA3AF",cursor:"pointer",fontSize:16,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"inherit"}}>×</button>
                  )}
                </div>
              </div>
            ))}

            {form.packages.length>0&&(
              <div style={{fontSize:11,color:"#9CA3AF",marginBottom:8}}>
                Package {form.packages.length} of {form.packages.length} — products with multiple boxes (e.g. flat-pack furniture) can have more than one.
              </div>
            )}

            <div style={{display:"flex",gap:8,marginTop:4,marginBottom:formError?8:0}}>
              <button onClick={addPackage} style={{flex:1,background:"#F9FAFB",color:"#6B7280",border:"1.5px dashed #D1D5DB",borderRadius:8,padding:"8px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                + Add another box
              </button>
              <button onClick={addProduct} disabled={!canAdd}
                style={{flex:1,background:canAdd?"#1E3A5F":"#F3F4F6",color:canAdd?"#fff":"#9CA3AF",border:"none",borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:600,cursor:canAdd?"pointer":"not-allowed",fontFamily:"inherit",transition:"background 0.2s"}}>
                + Add Product
              </button>
            </div>
            {formError&&<div style={{fontSize:12,color:"#EF4444",marginTop:4}}>{formError}</div>}

            </>)} {/* end itemType===boxed */}

            {products.length>0&&(
              <div style={{marginTop:16,display:"flex",flexDirection:"column",gap:10}}>
                {products.map(p=>(
                  <div key={p.id} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"12px 14px",background:"#F9FAFB",borderRadius:10,border:"1.5px solid #E5E7EB",borderLeft:`3px solid ${p.color}`}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:14,fontWeight:600,color:"#111827",marginBottom:4,display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                        {p.name}
                        {p.assembled&&<span style={{fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:99,background:"#FEF3C7",color:"#92400E",border:"1px solid #FDE68A"}}>ASSEMBLED</span>}
                      </div>
                      <div style={{fontSize:12,color:"#9CA3AF",marginBottom:6}}>
                        {p.boxes.length} package{p.boxes.length!==1?"s":""} · {p.boxes.reduce((s,b)=>s+b.l*b.w*b.h/1e6,0).toFixed(3)} m³
                      </div>
                      <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                        {p.boxes.map((b,i)=>(
                          <span key={i} style={{fontSize:11,fontWeight:600,padding:"2px 8px",borderRadius:99,background:p.color+"18",color:p.color,border:`1px solid ${p.color}44`,letterSpacing:"0.03em"}}>
                          {fmtDim(b.l,unit)}×{fmtDim(b.w,unit)}×{fmtDim(b.h,unit)} {unitLbl(unit)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button onClick={()=>removeProduct(p.id)} style={{background:"none",border:"none",color:"#9CA3AF",cursor:"pointer",fontSize:18,lineHeight:1,padding:"2px 4px",flexShrink:0,fontFamily:"inherit"}} title="Remove">×</button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* ── Car card ── */}
          <Card style={{marginTop:8}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
              <StepBadge n={2}/>
              <span style={{fontWeight:700,fontSize:16}}>Your Car</span>
            </div>

            {/* ── Saved cars quick-select (logged in + has saved cars) ── */}
            {user && savedCars.length > 0 && (
              <div style={{marginBottom:16}}>
                <Label>Your Garage</Label>
                <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                  {savedCars.map(car=>{
                    const isActive = car.make===make && car.model===model && String(car.year)===String(year);
                    return (
                      <button key={car.id} onClick={()=>selectSavedCar(car)}
                        style={{padding:"7px 12px",borderRadius:8,border:`1.5px solid ${isActive?"#1E3A5F":"#E5E7EB"}`,
                          background:isActive?"#1E3A5F":"#F9FAFB",color:isActive?"#fff":"#374151",
                          fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",
                          transition:"all 0.15s",textAlign:"left"}}>
                        <div style={{fontWeight:700}}>{car.nickname||`${car.make} ${car.model}`}</div>
                        <div style={{fontSize:10,opacity:0.75,marginTop:1}}>
                          {car.make} {car.model} · {car.year}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div>
                <Label>{user && savedCars.length > 0 ? "Or select a different car" : "Make"}</Label>
                <SelectInput value={make} onChange={e=>{setMake(e.target.value);setModel("");setYear("");setResult(null);}}>
                  <option value="">Select Make</option>
                  {makes.map(m=><option key={m} value={m}>{m}</option>)}
                </SelectInput>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>
                  <Label>Model</Label>
                  <SelectInput value={model} onChange={e=>{setModel(e.target.value);setYear("");setResult(null);}} disabled={!make}>
                    <option value="">Select Model</option>
                    {models.map(m=><option key={m} value={m}>{m}</option>)}
                  </SelectInput>
                </div>
                <div>
                  <Label>Year</Label>
                  <SelectInput value={year} onChange={e=>{setYear(e.target.value);setResult(null);}} disabled={!model}>
                    <option value="">Select Year</option>
                    {years.map(y=><option key={y} value={y}>{y}</option>)}
                  </SelectInput>
                </div>
              </div>

              {/* ── Save to garage checkbox + nickname ── */}
              {user && make && model && year && (
                <div>
                  <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",userSelect:"none"}}>
                    <input type="checkbox" checked={saveCarChecked}
                      onChange={e=>setSaveCarChecked(e.target.checked)}
                      style={{width:15,height:15,accentColor:"#1E3A5F",cursor:"pointer"}}/>
                    <span style={{fontSize:13,color:"#374151",fontWeight:500}}>Save this car to my garage</span>
                  </label>
                  {saveCarChecked&&(
                    <div style={{marginTop:8}}>
                      <Input
                        placeholder={`Nickname (e.g. "My Rogue", "Wife's SUV")`}
                        value={carNickname}
                        onChange={e=>setCarNickname(e.target.value)}
                        style={{fontSize:13}}/>
                      <div style={{fontSize:11,color:"#9CA3AF",marginTop:4}}>
                        Give it a nickname so you can tell your cars apart. Defaults to "{make} {model}" if left blank.
                      </div>
                    </div>
                  )}
                </div>
              )}

              {cargo&&(
                <div style={{background:"#EFF6FF",border:"1.5px solid #BFDBFE",borderRadius:10,padding:"12px 14px",fontSize:13,color:"#1E40AF"}}>
                  <div style={{fontWeight:700,marginBottom:4}}>{make} {model} {year} · {carType}</div>
                  <div style={{color:"#3B82F6"}}>Trunk space: {fmtDim(cargo.l,unit)} × {fmtDim(cargo.w,unit)} × {fmtDim(cargo.h,unit)} {unitLbl(unit)} &nbsp;≈&nbsp; {Math.round(cargo.l*cargo.w*cargo.h/1000)} L</div>
                  <div style={{color:"#93C5FD",fontSize:11,marginTop:4}}>* Approximate. Rear seats may need to be folded.</div>
                </div>
              )}
            </div>
            <button onClick={checkFit} disabled={!canCheck}
              style={{width:"100%",marginTop:20,padding:"14px",borderRadius:10,border:"none",background:canCheck?"#1E3A5F":"#F3F4F6",color:canCheck?"#fff":"#9CA3AF",fontWeight:700,fontSize:15,cursor:canCheck?"pointer":"not-allowed",display:"flex",alignItems:"center",justifyContent:"center",gap:10,fontFamily:"inherit",transition:"background 0.2s"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
              </svg>
              Check if it fits →
            </button>
          </Card>
        </div>{/* end 2-col grid */}

        {/* ── Result — full width ── */}
        <div ref={resultRef} style={{display:"flex",flexDirection:"column",gap:16}}>
          {result&&(
            <div style={{borderRadius:12,padding:isMobile?"14px":"20px 24px",display:"flex",alignItems:"flex-start",gap:isMobile?12:16,
              background: result.fits ? "#ECFDF5" : result.fitsFolded ? "#EFF6FF" : result.fitsDisassembled ? "#FFFBEB" : "#FEF2F2",
              border:`2px solid ${result.fits?"#6EE7B7":result.fitsFolded?"#93C5FD":result.fitsDisassembled?"#FDE68A":"#FCA5A5"}`,
              animation:"slideDown 0.3s ease"}}>
              <div style={{fontSize:isMobile?28:40,lineHeight:1,flexShrink:0}}>
                {result.fits?"🎉":result.fitsFolded?"🚗":result.fitsDisassembled?"🔧":"📦"}
              </div>
              <div style={{flex:1}}>
                <div style={{fontSize:isMobile?16:20,fontWeight:800,marginBottom:4,
                  color:result.fits?"#065F46":result.fitsFolded?"#1E40AF":result.fitsDisassembled?"#92400E":"#991B1B"}}>
                  {result.fits
                    ? "Yes — everything fits!"
                    : result.fitsFolded
                    ? "Fits with rear seats folded down"
                    : result.fitsDisassembled
                    ? "May fit if disassembled"
                    : "Doesn't fit in the trunk"}
                </div>
                <div style={{fontSize:14,lineHeight:1.6,
                  color:result.fits?"#047857":result.fitsFolded?"#1D4ED8":result.fitsDisassembled?"#B45309":"#B91C1C"}}>
                  {result.fits
                    ? `All ${products.length} product(s) · ${arrRef.current.length} box${arrRef.current.length!==1?"es":""} total — fits in the ${make} ${model}.`
                    : result.fitsFolded
                    ? <>
                        Doesn't fit with seats up, but <strong>fits when the rear seats are folded flat</strong>. The extended trunk space gives {fmtDim(result.foldedCargo?.l,unit)} {unitLbl(unit)} of depth.
                      </>
                    : result.fitsDisassembled
                    ? result.disassemblyNote
                    : `"${result.failedBox?.productName||"A box"}" couldn't be placed. Try a larger vehicle, or check if the item can be disassembled.`}
                </div>
                {result.fitsFolded&&(
                  <div style={{marginTop:8,fontSize:12,color:"#3B82F6",background:"#DBEAFE",borderRadius:6,padding:"6px 10px",display:"inline-block"}}>
                    ⚠️ Ensure your {make} {model} has fold-flat rear seats before loading
                  </div>
                )}
                {result.fitsDisassembled&&(
                  <div style={{marginTop:8,fontSize:12,color:"#92400E",background:"#FEF3C7",borderRadius:6,padding:"6px 10px"}}>
                    💡 Check the product manual for disassembly instructions. Re-run the check with the individual component dimensions once disassembled.
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{background:"#fff",border:"2px dashed #D1D5DB",borderRadius:14,padding:result?(isMobile?14:20):0,minHeight:isMobile?0:480,display:"flex",flexDirection:"column",gap:16}}>
            {!result&&(
              <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14,padding:isMobile?24:40}}>
                <div style={{width:72,height:72,borderRadius:16,background:"#F3F4F6",display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
                  </svg>
                </div>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:18,fontWeight:700,color:"#374151",marginBottom:6}}>Ready to Check</div>
                  <div style={{fontSize:14,color:"#9CA3AF",lineHeight:1.6}}>Add your product dimensions and select your car<br/>to see if everything fits.</div>
                </div>
              </div>
            )}

            {result&&(
              <>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
                  {!isMobile&&<div style={{fontSize:13,color:"#6B7280"}}>💡 Drag boxes in the top view to rearrange</div>}
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {[["both","All"],["top","Top"],["side","Side"],["3d","3D"]].map(([v,lbl])=>(
                      <button key={v} onClick={()=>setActiveView(v)} style={{padding:isMobile?"6px 10px":"6px 14px",borderRadius:8,border:"1.5px solid",fontSize:isMobile?12:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",borderColor:activeView===v?"#3B82F6":"#E5E7EB",background:activeView===v?"#EFF6FF":"#fff",color:activeView===v?"#2563EB":"#6B7280"}}>{lbl}</button>
                    ))}
                  </div>
                </div>

                <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
                  {(activeView==="both"||activeView==="top")&&(
                    <div style={{flex:1,minWidth:isMobile?0:240}}>
                      <div style={{fontSize:11,fontWeight:600,color:"#6B7280",letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8}}>Top View — Looking Down</div>
                      <canvas ref={topRef} width={560} height={400} style={{width:"100%",display:"block",borderRadius:10,border:"1.5px solid #E5E7EB",cursor:dragging!==null?"grabbing":"grab"}}
                        onMouseDown={onMD} onMouseMove={onMM} onMouseUp={onMU} onMouseLeave={onMU} onTouchStart={onTS} onTouchMove={onTM} onTouchEnd={onMU}/>
                    </div>
                  )}
                  {(activeView==="both"||activeView==="side")&&(
                    <div style={{flex:1,minWidth:isMobile?0:240}}>
                      <div style={{fontSize:11,fontWeight:600,color:"#6B7280",letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8}}>Side View — From the Back</div>
                      <canvas ref={sideRef} width={560} height={340} style={{width:"100%",display:"block",borderRadius:10,border:"1.5px solid #E5E7EB",cursor:"default"}}/>
                    </div>
                  )}
                </div>

                {(activeView==="both"||activeView==="3d")&&(
                  <div>
                    <div style={{fontSize:11,fontWeight:600,color:"#6B7280",letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8}}>3D View — Your {make} {model}</div>
                    <Car3DView cargo={cargo} carType={carType} boxes={boxesRef.current} unit={unit} hlId={hlId} preferFold={!!result.fitsFolded}/>
                  </div>
                )}

                <div style={{display:"flex",flexWrap:"wrap",gap:12}}>
                  {products.map(p=>(
                    <div key={p.id} style={{display:"flex",alignItems:"center",gap:7,fontSize:13,color:"#374151",cursor:"default"}} onMouseEnter={()=>setHlId(`${p.id}-0`)} onMouseLeave={()=>setHlId(null)}>
                      <div style={{width:12,height:12,borderRadius:3,background:p.color,flexShrink:0}}/>
                      <span style={{maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:500}}>{p.name}</span>
                      <span style={{color:"#9CA3AF",fontSize:12}}>({p.boxes.length} pkg)</span>
                    </div>
                  ))}
                </div>

                <div style={{background:"#F9FAFB",borderRadius:10,padding:"14px 16px",border:"1.5px solid #E5E7EB"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"#6B7280",letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:12}}>Packing Summary</div>
                  <div style={{display:"grid",gridTemplateColumns:`repeat(auto-fill,minmax(${isMobile?140:175}px,1fr))`,gap:12}}>
                    {arrRef.current.map((b,i)=>(
                      <div key={i} style={{borderLeft:`3px solid ${b.color}`,paddingLeft:10}}>
                        <div style={{fontSize:13,fontWeight:600,color:"#111827",marginBottom:2}}>{b.productName?.substring(0,22)}</div>
                        <div style={{fontSize:12,color:"#6B7280"}}>{fmtDim(b.rl,unit)}×{fmtDim(b.rw,unit)}×{fmtDim(b.rh,unit)} {unitLbl(unit)}</div>
                        <div style={{fontSize:11,color:"#9CA3AF"}}>x{Math.round(b.x)} y{Math.round(b.y)} z{Math.round(b.z)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── My Cars (Garage) slide-in panel ── */}
      {showCarsPanel&&(
        <>
          <div onClick={()=>setShowCarsPanel(false)}
            style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.3)",zIndex:200,backdropFilter:"blur(2px)"}}/>
          <div style={{position:"fixed",top:0,right:0,bottom:0,width:isMobile?"100vw":420,
            background:"#fff",zIndex:201,boxShadow:"-4px 0 24px rgba(0,0,0,0.12)",
            display:"flex",flexDirection:"column",animation:"slideIn 0.22s ease"}}>
            {/* Header */}
            <div style={{padding:"18px 20px",borderBottom:"1px solid #E5E7EB",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{fontWeight:700,fontSize:16,color:"#111827"}}>My Garage</div>
                <div style={{fontSize:12,color:"#9CA3AF",marginTop:2}}>Your saved cars — click one to load it</div>
              </div>
              <button onClick={()=>setShowCarsPanel(false)}
                style={{background:"none",border:"none",fontSize:20,color:"#9CA3AF",cursor:"pointer",padding:"4px 6px",fontFamily:"inherit",lineHeight:1}}>✕</button>
            </div>
            {/* Body */}
            <div style={{flex:1,overflowY:"auto",padding:"12px 16px",display:"flex",flexDirection:"column",gap:10}}>
              {savedCars.length===0&&(
                <div style={{textAlign:"center",padding:"40px 20px",color:"#9CA3AF",fontSize:14,lineHeight:1.6}}>
                  No cars saved yet.<br/>Select a car and check the "Save this car to my garage" box when running a check.
                </div>
              )}
              {savedCars.map(car=>{
                const isActive = car.make===make && car.model===model && String(car.year)===String(year);
                return (
                  <div key={car.id}
                    style={{borderRadius:10,border:`1.5px solid ${isActive?"#1E3A5F":"#E5E7EB"}`,
                      background:isActive?"#F0F4FF":"#F9FAFB",padding:"14px 16px",
                      display:"flex",alignItems:"center",gap:12,cursor:"pointer",transition:"all 0.15s"}}
                    onClick={()=>selectSavedCar(car)}>
                    {/* Car icon */}
                    <div style={{width:40,height:40,borderRadius:10,
                      background:isActive?"#1E3A5F":"#E5E7EB",
                      display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>
                      🚗
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:700,fontSize:14,color:isActive?"#1E3A5F":"#111827",
                        overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                        {car.nickname || `${car.make} ${car.model}`}
                      </div>
                      <div style={{fontSize:12,color:"#6B7280",marginTop:2}}>
                        {car.make} {car.model} · {car.year}
                        {car.make&&CARS[car.make]?.[car.model]?
                          ` · ${CARS[car.make][car.model].type}`:""
                        }
                      </div>
                      {isActive&&(
                        <div style={{fontSize:10,color:"#1E3A5F",fontWeight:700,marginTop:3,
                          letterSpacing:"0.05em",textTransform:"uppercase"}}>
                          Currently selected
                        </div>
                      )}
                    </div>
                    <button
                      onClick={e=>{e.stopPropagation();deleteSavedCar(car.id);}}
                      title="Remove from garage"
                      style={{background:"none",border:"1px solid #FCA5A5",borderRadius:6,
                        color:"#EF4444",cursor:"pointer",fontSize:12,padding:"4px 8px",
                        fontFamily:"inherit",flexShrink:0,lineHeight:1}}>
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
            {/* Footer — add current car shortcut */}
            {make&&model&&year&&(
              <div style={{padding:"14px 16px",borderTop:"1px solid #E5E7EB",background:"#F9FAFB"}}>
                <div style={{fontSize:12,color:"#6B7280",marginBottom:8}}>
                  Current: <strong>{make} {model} {year}</strong>
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <Input
                    placeholder={`Nickname (e.g. "My Rogue")`}
                    value={carNickname}
                    onChange={e=>setCarNickname(e.target.value)}
                    style={{fontSize:13,flex:1}}/>
                  <button onClick={async()=>{await saveCarToGarage();setShowCarsPanel(false);}}
                    style={{background:"#1E3A5F",color:"#fff",border:"none",borderRadius:8,
                      padding:"10px 14px",fontSize:13,fontWeight:600,cursor:"pointer",
                      fontFamily:"inherit",whiteSpace:"nowrap",flexShrink:0}}>
                    + Save
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── History slide-in panel ── */}
      {showHistory&&(
        <>
          {/* Backdrop */}
          <div onClick={()=>setShowHistory(false)}
            style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.3)",zIndex:200,backdropFilter:"blur(2px)"}}/>
          {/* Panel */}
          <div style={{position:"fixed",top:0,right:0,bottom:0,width:isMobile?"100vw":420,
            background:"#fff",zIndex:201,boxShadow:"-4px 0 24px rgba(0,0,0,0.12)",
            display:"flex",flexDirection:"column",animation:"slideIn 0.22s ease"}}>
            {/* Header */}
            <div style={{padding:"18px 20px",borderBottom:"1px solid #E5E7EB",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{fontWeight:700,fontSize:16,color:"#111827"}}>My Check History</div>
                <div style={{fontSize:12,color:"#9CA3AF",marginTop:2}}>Last 15 checks — saved to your account</div>
              </div>
              <button onClick={()=>setShowHistory(false)}
                style={{background:"none",border:"none",fontSize:20,color:"#9CA3AF",cursor:"pointer",padding:"4px 6px",fontFamily:"inherit",lineHeight:1}}>✕</button>
            </div>
            {/* Body */}
            <div style={{flex:1,overflowY:"auto",padding:"12px 16px",display:"flex",flexDirection:"column",gap:10}}>
              {history.length===0&&(
                <div style={{textAlign:"center",padding:"40px 20px",color:"#9CA3AF",fontSize:14}}>
                  No checks yet — run your first fit check to see history here.
                </div>
              )}
              {history.map((h,i)=>{
                const resultMeta = {
                  fits:           { bg:"#ECFDF5", border:"#6EE7B7", color:"#065F46", icon:"🎉", label:"Fits" },
                  fits_folded:    { bg:"#EFF6FF", border:"#93C5FD", color:"#1E40AF", icon:"🚗", label:"Fits (seats folded)" },
                  fits_disassembled:{ bg:"#FFFBEB", border:"#FDE68A", color:"#92400E", icon:"🔧", label:"Try disassembling" },
                  no_fit:         { bg:"#FEF2F2", border:"#FCA5A5", color:"#991B1B", icon:"📦", label:"Doesn't fit" },
                }[h.result] || { bg:"#F3F4F6", border:"#E5E7EB", color:"#6B7280", icon:"❓", label:h.result };
                const date = new Date(h.created_at);
                const dateStr = date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
                return (
                  <div key={h.id||i} style={{borderRadius:10,border:`1.5px solid ${resultMeta.border}`,
                    background:resultMeta.bg,padding:"12px 14px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:5}}>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <span style={{fontSize:16}}>{resultMeta.icon}</span>
                        <span style={{fontSize:12,fontWeight:700,color:resultMeta.color}}>{resultMeta.label}</span>
                      </div>
                      <span style={{fontSize:11,color:"#9CA3AF"}}>{dateStr}</span>
                    </div>
                    <div style={{fontSize:13,fontWeight:600,color:"#111827",marginBottom:2,
                      overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.product_names||"—"}</div>
                    <div style={{fontSize:12,color:"#6B7280"}}>{h.car_make} {h.car_model} {h.car_year}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideDown { from{opacity:0;transform:translateY(-10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideIn { from{opacity:0;transform:translateX(32px)} to{opacity:1;transform:translateX(0)} }
        * { box-sizing: border-box; }
        button, a { touch-action: manipulation; }
        input, select, textarea { font-size: 16px !important; }
        select:disabled { opacity: 0.5; cursor: not-allowed; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #F3F4F6; }
        ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 3px; }
      `}</style>
    </div>
  );
}

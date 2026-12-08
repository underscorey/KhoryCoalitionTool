import { CURRENT_GLOVELI_PARTY_ID } from "../types";

export interface Person {
  id: string;
  name: string;
  defaultPartyId: string;
  imageUrl?: string;
  availableInPresets?: string[];
}

export interface CabinetSlot {
  id: string;
  title: string;
  personId: string | null;
}

export interface CabinetDefaults {
  slots: CabinetSlot[];
  speakerPersonId: string | null;
  piefPersonId: string | null;
}

export const VACANT_PERSON_ID = "vacant";

export const PARTY_OVERRIDES_1992: Record<string, string> = {
  antan_aksor:          "lu",
  redian_bortsebi:      "lu",
  daniel_rob:           "lu",
  alexsandr_gloveli_lu: "lu",
  meriam_beridze:       "lu",
  andro_djaci:          "lu",
  ilham_shikhlynski:    "lu",
  hamo_murray:          "lu",
};

export function getPersonPartyId(person: Person, presetId: string): string {
  if (presetId === "1992" || presetId === "current") {
    return PARTY_OVERRIDES_1992[person.id] ?? person.defaultPartyId;
  }
  return person.defaultPartyId;
}

export const ALL_PERSONS: Person[] = [
  // DLPK
  { id: "nikolay_gelayev",        name: "Nikole Geliav",          defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/e/e8/NikolaiGelayev_%28Khory%29.webp/220px-NikolaiGelayev_%28Khory%29.webp.png" },
  { id: "ieremia_agravian",       name: "Ieremia Ágravian",       defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/0/0b/YeremiaAgravyan.webp/220px-YeremiaAgravyan.webp.png" },
  { id: "frederik_ordzhonikidze", name: "Frederik Ordzonikidze",  defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/0/01/Ordzhonikidze2.webp" },
  { id: "kostia_borisov",         name: "Kostia Borisáv",         defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/3/34/Kostia_Borisov_1991.webp" },
  { id: "artoyt_kukava",          name: "Ártuit Kukáva",          defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/8/83/Artoyt_Kukava_1991.webp/220px-Artoyt_Kukava_1991.webp.png" },
  { id: "nikolai_reneree",        name: "Nikole Renari",          defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/6/6b/Reneree.webp/800px-Reneree.webp.png" },
  { id: "kakasos_madacivili",     name: "Kákásos Mádácivili",     defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/b/ba/Madashvilli2.webp/100px-Madashvilli2.webp.png" },
  { id: "piotir_cigorin",         name: "Piotir Cigorin",         defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/5/54/Pyotr_Chigorin_1993.webp" },
  { id: "dimitri_moroz",          name: "Dimitri Moroz",          defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/e/eb/Dimitri_Moroz_1993.webp" },
  { id: "siegfried_drago",        name: "Sigrid Drágo",           defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/6/6d/Drago.webp/100px-Drago.webp.png" },
  { id: "artoym_melikshivili",    name: "Ártium Melikicvili",     defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/6/6d/Melikishvili.webp" },
  { id: "eldar_tovmasian",        name: "Eldár Tovmásian",        defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/7/74/Eld%C3%A1r_Tovm%C3%A1sian_1993.webp" },
  { id: "stojan_kolisevski",      name: "Stoján Kolisevki",       defaultPartyId: "dlpk", imageUrl: "https://static.wikitide.net/khorywiki/thumb/7/73/Stojan_Kolisevski_1991.webp/446px-Stojan_Kolisevski_1991.webp.png" },
  { id: "ramaz_khatib",           name: "Ramaz Khatib",           defaultPartyId: "dlpk" },
  // KD
  { id: "tamaz_davitan",          name: "Támáz Dávitan",          defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/0/0e/TamazDavitan.webp" },
  { id: "anasteija_japaridze",    name: "Ánasteija Jáparidze",    defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/a/ad/Anastasia_Japaridze_1991.webp" },
  { id: "kita_popkhadze",         name: "Kita Popkádze",          defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/c/c5/Kita_Popkhadze_1991.webp" },
  { id: "grigol_snajder",         name: "Grigol Najder",          defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/5/51/Grigoli_Snajder_1993.webp" },
  { id: "andro_eniucin",          name: "Ándro Eniucin",          defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/thumb/1/1b/Licheli.webp/800px-Licheli.webp.png" },
  { id: "aslan_sherif",           name: "Aslan Sherif",           defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/0/09/Aslan_Sherif_1992.webp" },
  { id: "alexios_georgiu",        name: "Áleksios Djiordjiu",     defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/d/dc/Alexios_Georgiu_1990.webp" },
  { id: "herzouk_mcgorningan",    name: "Herzuk Magornian",       defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/9/9d/Herzouk_McGorningan_1991.webp" },
  { id: "gevroki_raston",         name: "Gevroki Raston",         defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/c/ca/RastonNew.webp" },
  { id: "malak_fidescz",          name: "Málák Fidez",            defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/1/1e/Malak_Fidescz_1991.webp" },
  { id: "markoz_misanicvili",     name: "Márkoz Misánicvili",     defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/9/9f/M%C3%A1rkoz_Mis%C3%A1nicvili_1993.webp" },
  { id: "alexie_morozav",         name: "Alexie Moro´zav",        defaultPartyId: "kd",   imageUrl: "https://static.wikitide.net/khorywiki/3/3a/Alexie_Moroz%C3%A1v_1993.webp" },
  { id: "siuzana_gasrikava_zilanavsi", name: "Siuzána Gásrikáva Zilanávsi", defaultPartyId: "kd" },
  // IPA
  { id: "gartios_djanklerus",     name: "Gartios Jánkleras",      defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/a/a9/GartiosJanklerus.webp" },
  { id: "ili_nakani",             name: "Ili Nakáni",             defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/1/1e/Nakani3.webp" },
  { id: "bran_shveitsash",        name: "Brán Cvietsác",          defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/7/73/Shveitsash.webp" },
  { id: "jartir_hikilah",         name: "Djártir Hikila",         defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/f/f3/Jartir_Hikilah_1992.webp" },
  { id: "alexsandr_gloveli_ipa",  name: "Áleksándur Gloveli",     defaultPartyId: "ipa" },
  { id: "andreiy_shuvetavili",    name: "Ándrie Cuvetavili",      defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/f/f9/Shuvetavili.png" },
  { id: "kari_bakvertia",         name: "Kári Bákvertia",         defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/9/95/Baksvertia2.webp/100px-Baksvertia2.webp.png" },
  { id: "parviz_hikilah",         name: "Párviz Hikila",          defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/9/9b/Parviz.png" },
  { id: "eren_lomidze",           name: "Eren Lomidze",           defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/0/0f/Eren_Lomidze_1991.webp" },
  { id: "marek_rukasz",           name: "Marek Rukáz",            defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/f/f8/Marek_Rukasz_1990.webp/220px-Marek_Rukasz_1990.webp.png" },
  { id: "ghalib_hikilah",         name: "Gálib Hikila",           defaultPartyId: "ipa",  imageUrl: "https://static.wikitide.net/khorywiki/8/8c/Ghalib_Hikilah_1990.webp" },
  // PDDP
  { id: "badshah_ohanyan",        name: "Badshah Ohanyan",        defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/3/3c/BadshahOhanyan2.webp" },
  { id: "knut_nozadze",           name: "Knut Nozadze",           defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/1/1e/Nozadze2.webp" },
  { id: "mahatir_ibn_rushd",      name: "Mahatir ibn Rushd",      defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/7/7b/Mahathir_ibn_Rushd_1993.webp" },
  { id: "takiyudin_murad",        name: "Takiyudin Murad",        defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/a/a2/Murad2.webp" },
  { id: "magomedkhan_nutsalov",   name: "Magomedkhan Nutsalov",   defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/e/e8/Magomedkhan_Nutsalov_1993.webp" },
  { id: "farid_quliyev",          name: "Farid Quliyev",          defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/a/a6/Farid_Quliyev_1993.webp" },
  { id: "aslan_dudayev",          name: "Aslan Dudayev",          defaultPartyId: "pddp", imageUrl: "https://static.wikitide.net/khorywiki/4/46/Aslan_Dudayev_1991.webp" },
  { id: "sayyid_valizedeh",       name: "Sayyid Valizedeh",       defaultPartyId: "pddp", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/6/6f/Habibollah_Peyman.jpg" },
  // LB (Nov1991 party) / under LU in 1992
  { id: "antan_aksor",            name: "Ántán Áksor",            defaultPartyId: "lb",   imageUrl: "https://static.wikitide.net/khorywiki/3/33/Antan_Aksor_1991.webp" },
  { id: "redian_bortsebi",        name: "Redian Bortsebi",        defaultPartyId: "lb",   imageUrl: "https://static.wikitide.net/khorywiki/thumb/8/8b/RadiantHill.webp/220px-RadiantHill.webp.png" },
  { id: "daniel_rob",             name: "Dániel Ráb",             defaultPartyId: "lb",   imageUrl: "https://static.wikitide.net/khorywiki/thumb/9/9e/DanielRobLB.webp/220px-DanielRobLB.webp.png" },
  { id: "alexsandr_gloveli_lu",   name: "Álexsándur Gloveli",     defaultPartyId: "lb", imageUrl: "https://static.wikitide.net/khorywiki/b/b8/%C3%81lexs%C3%A1ndur_Gloveli_1993.webp" },
  // LRF (Nov1991 party) / under LU in 1992
  { id: "meriam_beridze",         name: "Meriam Beridze",         defaultPartyId: "lrf",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/0/00/MariamBeridze.webp/220px-MariamBeridze.webp.png" },
  { id: "andro_djaci",            name: "Ándro Djáci",            defaultPartyId: "lrf",  imageUrl: "https://static.wikitide.net/khorywiki/3/35/JaciFinal.webp" },
  { id: "ilham_shikhlynski",      name: "Ilhám Ciklinki",         defaultPartyId: "lrf",  imageUrl: "https://static.wikitide.net/khorywiki/0/03/Ilham_Shikhlynski_1991.webp" },
  { id: "hamo_murray",            name: "Hamo Murray",            defaultPartyId: "lrf",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/8/82/Hamomurray.webp/800px-Hamomurray.webp.png" },
  // TEEL
  { id: "vasil_rokva",            name: "Vásil Rokva",            defaultPartyId: "teel", imageUrl: "https://static.wikitide.net/khorywiki/thumb/c/cf/Rokva.webp/124px-Rokva.webp.png" },
  { id: "petre_vachnadze",        name: "Petre Vátcnádze",        defaultPartyId: "teel", imageUrl: "https://static.wikitide.net/khorywiki/c/c8/Petre_Vachnadze_1993.webp" },
  { id: "canaan_altmeni",         name: "Canaan Altmeni",         defaultPartyId: "teel", imageUrl: "https://static.wikitide.net/khorywiki/c/c5/Canaan_Altmeni_1993.webp" },
  { id: "toma_meski",             name: "Toma Meski",             defaultPartyId: "teel", imageUrl: "https://static.wikitide.net/khorywiki/1/12/Mekshi.webp" },
  { id: "gik_pitkelevet",         name: "Gik Pitkelávet",         defaultPartyId: "teel", imageUrl: "https://static.wikitide.net/khorywiki/0/09/Gik_Pitkel%C3%A1vet_1993.webp" },
  { id: "hamo_murray_teel",       name: "Hamo Murray",            defaultPartyId: "teel", imageUrl: "https://static.wikitide.net/khorywiki/thumb/8/82/Hamomurray.webp/800px-Hamomurray.webp.png" },
  // S (Solidarity)
  { id: "svaro_mosidze",          name: "Sváro Mosidze",          defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/2/2c/Mosidze.webp" },
  { id: "djiordji_woytinsky",     name: "Djiordji Votinsi",       defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/thumb/a/aa/Georgi_Woytinsky_1991.webp/220px-Georgi_Woytinsky_1991.webp.png" },
  { id: "tamerlan_dagliyev",      name: "Tamerlan Dagliyev",      defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/9/96/TamerlanDagliyev.webp" },
  { id: "roman_kozlowski",        name: "Román Kozlosi",          defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/5/57/Roman_Kozlowski_1991.webp" },
  { id: "donariyvich_andonovo",   name: "Doniárivic Andánovo",    defaultPartyId: "s" },
  { id: "andrian_carlavadze",     name: "Ándrian Cárlavádze",     defaultPartyId: "s",    imageUrl: "/andrian-carlavadze-1993.webp" },
  { id: "iovane_svanidze",        name: "Iováne Svanidze",        defaultPartyId: "s" },
  { id: "cori_mamuli",            name: "Cori Mamuli",            defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/f/fc/Cori_Mamuli_1993.webp" },
  { id: "ketevan_melkonyan",     name: "Ketevan Melkonyan",     defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/e/ef/Ketevan_Melkonyan_1993.webp" },
  { id: "tsitsa_tsiklari",        name: "Tsitsa Tsiklari",        defaultPartyId: "s",    imageUrl: "https://static.wikitide.net/khorywiki/3/3b/Tsitsa_Tsiklari_1993.webp" },
  // KPP
  { id: "marakas_murtan",         name: "Márakas Murtan",         defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/8/8c/M%C3%A1rakasMurtan1993.webp/220px-M%C3%A1rakasMurtan1993.webp.png" },
  { id: "gili_yakolev",           name: "Gili Yakolev",           defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/8/8a/Gili_Yakolev_1992.webp" },
  { id: "ziviad_abakelia",        name: "Ziviád Ábakelia",        defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/2/29/Ziviad_Abakelia_1991.webp" },
  { id: "mikel_baladze",          name: "Mikel ßáládze",          defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/9/9f/Mikel_%C3%9Faladze_1990.webp/220px-Mikel_%C3%9Faladze_1990.webp.png" },
  { id: "zirik_zarinacvili",      name: "Zirik Zarinácvili",      defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/thumb/d/df/Zirik_Zarinacvili_1993.webp/220px-Zirik_Zarinacvili_1993.webp.png" },
  { id: "irakli_otaracvili",      name: "Irákli Otárácvili",      defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/8/80/IrakliOtarashvili.webp" },
  { id: "davit_riazeli",          name: "Davit Riazeli",          defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/9/9c/Rayazeli.webp" },
  { id: "coba_vladimir",          name: "Koba Valadmir",          defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/b/be/Vladimir.png" },
  { id: "gurgen_toreli",          name: "Gurgen Toreli",          defaultPartyId: "kpp",  imageUrl: "https://static.wikitide.net/khorywiki/c/c3/Gurgen_Toreli_1993.webp" },
  // Current-only personal party
  { id: "alexsandr_gloveli_personal", name: "Álexsándur Gloveli", defaultPartyId: CURRENT_GLOVELI_PARTY_ID, imageUrl: "https://static.wikitide.net/khorywiki/b/b8/%C3%81lexs%C3%A1ndur_Gloveli_1993.webp", availableInPresets: ["current"] },
  // NM
  { id: "jiorji_palavili",        name: "Djiordji Pálavili",      defaultPartyId: "nm",   imageUrl: "https://static.wikitide.net/khorywiki/1/1b/Jiorji_Palavili_1991.webp" },
  { id: "horchav_bulgaron",       name: "Horcáv Balgarán",        defaultPartyId: "nm",   imageUrl: "https://static.wikitide.net/khorywiki/thumb/e/e1/Horchav_Bulgaron_1990.webp/220px-Horchav_Bulgaron_1990.webp.png" },
  { id: "maxim_igor",             name: "Máksim Igor",            defaultPartyId: "nm",   imageUrl: "https://static.wikitide.net/khorywiki/e/ed/Maxim_Igor_1991.webp" },
  { id: "irakli_ivanishvili",     name: "Irákli Ivánicvili",      defaultPartyId: "nm",   imageUrl: "https://static.wikitide.net/khorywiki/e/ef/Irakli_Ivanishvili_1991.webp" },
  { id: "iakob_jorjadze",         name: "Iákob Djordjádze",       defaultPartyId: "nm",   imageUrl: "https://static.wikitide.net/khorywiki/5/55/Iakob_Jorjadze_1991.webp" },
];

const CABINET_DEFAULTS_1992_BASE: CabinetDefaults = {
  slots: [
    { id: "s1",  title: "First Minister",                                    personId: "tamaz_davitan" },
    { id: "s2",  title: "Second Minister",                                   personId: "knut_nozadze" },
    { id: "s3",  title: "Minister for Economy, Finance, and Trade",          personId: "kari_bakvertia" },
    { id: "s4",  title: "Minister for Foreign Affairs",                      personId: "ieremia_agravian" },
    { id: "s5",  title: "Minister for Defence and Veterans' Affairs",        personId: "piotir_cigorin" },
    { id: "s6",  title: "Minister for Justice and Public Safety",            personId: "knut_nozadze" },
    { id: "s7",  title: "Minister for Agriculture and Rural Affairs",        personId: "gartios_djanklerus" },
    { id: "s8",  title: "Minister for Labour",                               personId: "frederik_ordzhonikidze" },
    { id: "s9",  title: "Minister for Infrastructure, Transportation, and Energy", personId: "bran_shveitsash" },
    { id: "s10", title: "Minister for Housing and Urban Development",        personId: "gevroki_raston" },
    { id: "s11", title: "Minister for Health",                               personId: "grigol_snajder" },
    { id: "s12", title: "Minister for Education",                            personId: "eldar_tovmasian" },
    { id: "s13", title: "Minister for the Interior and Social Welfare",      personId: "badshah_ohanyan" },
    { id: "s14", title: "Minister for Dovlistan",                            personId: "farid_quliyev" },
    { id: "s15", title: "Minister for Science, Technology, and Innovation",  personId: "andro_eniucin" },
    { id: "s16", title: "Minister for Intergovernmental Affairs",            personId: "kari_bakvertia" },
    { id: "s17", title: "Minister for Culture and Equality",                 personId: "andreiy_shuvetavili" },
  ],
  speakerPersonId: "andro_djaci",
  piefPersonId: "mikel_baladze",
};

export const CABINET_DEFAULTS_CURRENT: CabinetDefaults = {
  slots: CABINET_DEFAULTS_1992_BASE.slots.map(slot => ({ ...slot })),
  speakerPersonId: CABINET_DEFAULTS_1992_BASE.speakerPersonId,
  piefPersonId: CABINET_DEFAULTS_1992_BASE.piefPersonId,
};

export const CABINET_DEFAULTS_1992: CabinetDefaults = {
  ...CABINET_DEFAULTS_1992_BASE,
  slots: CABINET_DEFAULTS_1992_BASE.slots.map(slot => {
    const replacements: Record<string, string> = {
      s3: "ili_nakani",
      s5: "anasteija_japaridze",
      s12: "andreiy_shuvetavili",
      s14: "takiyudin_murad",
      s16: "gartios_djanklerus",
    };
    return replacements[slot.id] ? { ...slot, personId: replacements[slot.id] } : { ...slot };
  }),
};

export const CABINET_DEFAULTS_NOV1991: CabinetDefaults = {
  slots: [
    { id: "s1",  title: "First Minister",              personId: "tamaz_davitan" },
    { id: "s2",  title: "Second Minister",             personId: "artoyt_kukava" },
    { id: "s3",  title: "Minister of the Economy",     personId: "artoyt_kukava" },
    { id: "s4",  title: "Minister of Foreign Affairs", personId: "siegfried_drago" },
    { id: "s5",  title: "Minister of Defence",         personId: "anasteija_japaridze" },
    { id: "s6",  title: "Minister of Justice",         personId: "knut_nozadze" },
    { id: "s7",  title: "Minister of Labour",          personId: "frederik_ordzhonikidze" },
    { id: "s8",  title: "Minister of Infrastructure",  personId: "alexsandr_gloveli_ipa" },
    { id: "s9",  title: "Minister of Agriculture",     personId: "gartios_djanklerus" },
    { id: "s10", title: "Minister of Health",          personId: "grigol_snajder" },
    { id: "s11", title: "Minister of Education",       personId: "kari_bakvertia" },
  ],
  speakerPersonId: "badshah_ohanyan",
  piefPersonId: "mikel_baladze",
};

export function getCabinetDefaults(presetId: string): CabinetDefaults {
  if (presetId === "nov1991") return CABINET_DEFAULTS_NOV1991;
  if (presetId === "current") return CABINET_DEFAULTS_CURRENT;
  return CABINET_DEFAULTS_1992;
}

let _slotCounter = 200;
export function genSlotId() { return `custom_slot_${++_slotCounter}`; }

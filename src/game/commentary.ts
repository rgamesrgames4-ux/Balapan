import { ANIMAL_BY_ID, SOLO_WHITE_RIVAL } from './animals';
import type { AnimalId, BroadcastMessage } from './types';

function labelAnimal(id: AnimalId, playerId: AnimalId, isSolo = false): string {
  if (isSolo && id !== playerId) {
    return SOLO_WHITE_RIVAL.name;
  }
  const spec = ANIMAL_BY_ID[id];
  return id === playerId ? `P1 ${spec.name}` : spec.name;
}

export function getGateCountdownMessage(
  raceNumber: number,
  trackScreens = 5,
  modeName?: string,
  isSolo = false,
  bossAnimalId: AnimalId | null = null,
): BroadcastMessage {
  const modeLabel = modeName ? `${modeName} (${trackScreens} Layar)` : `Lintasan ${trackScreens} Layar`;
  if (isSolo) {
    return {
      mood: 'normal',
      banner: `Duel Solo 1v1 · ${trackScreens} Layar`,
      liveText: `Duel 1v1 siap! Pemain 1 berhadapan langsung dengan ${SOLO_WHITE_RIVAL.name} polos!`,
      analystText: `Jarak ${trackScreens} layar — Menang +250 Koin, Kalah +100 Koin. Lawan putih tanpa rekor main.`,
    };
  }
  if (bossAnimalId) {
    const bossName = ANIMAL_BY_ID[bossAnimalId].name;
    return {
      mood: 'climax',
      banner: `BOS MUNCUL · ${bossName} (2× Besar)!`,
      liveText: `AWAS! BOS ${bossName} berukuran 2× lipat dan 1,5× lebih cepat siap bertanding!`,
      analystText: `Seluruh 8 hewan siap di gerbang start ${modeLabel}! Waspadai akselerasi sang BOS.`,
    };
  }
  return {
    mood: 'normal',
    banner: `Siaran Langsung · ${modeLabel}`,
    liveText: `Balapan ${raceNumber}, seluruh 8 hewan siap di gerbang start!`,
    analystText: `Perhatikan lonjakan awal dan atur stamina untuk lintasan ${trackScreens} layar.`,
  };
}

export function getRaceStartMessage(
  playerId: AnimalId,
  isSolo = false,
  bossAnimalId: AnimalId | null = null,
): BroadcastMessage {
  const pName = ANIMAL_BY_ID[playerId].name;
  if (isSolo) {
    return {
      mood: 'normal',
      banner: 'Gerbang Terbuka · Duel Solo 1v1!',
      liveText: `Duel 2 hewan dimulai! P1 ${pName} melesat melawan ${SOLO_WHITE_RIVAL.name}!`,
      analystText: 'Lintasan Solo 3 layar cepat — jaga kecepatan sampai menyentuh garis finish!',
    };
  }
  if (bossAnimalId) {
    const bossName = ANIMAL_BY_ID[bossAnimalId].name;
    return {
      mood: 'climax',
      banner: `Start · Tantangan BOS ${bossName}!`,
      liveText: `Gerbang terbuka! P1 ${pName} menghadapi BOS ${bossName} raksasa!`,
      analystText: `BOS berlari 1,5× lebih cepat — atur ritme dan manfaatkan tombol PACU di saat tepat!`,
    };
  }
  return {
    mood: 'normal',
    banner: 'Gerbang Terbuka · Start Serentak!',
    liveText: 'Gerbang terbuka! Delapan peserta melesat bersamaan!',
    analystText: `P1 mengendalikan ${pName}. Hemat energi di layar awal, tancap gas di tikungan akhir!`,
  };
}

export function getLeadChangeMessage(
  leaderId: AnimalId,
  secondId: AnimalId,
  playerId: AnimalId,
  remainingMeters: number,
  trackScreens = 5,
  isSolo = false,
): BroadcastMessage {
  const leader = labelAnimal(leaderId, playerId, isSolo);
  const second = labelAnimal(secondId, playerId, isSolo);
  if (remainingMeters <= 1200) {
    return {
      mood: 'lead_change',
      banner: 'Perebutan Posisi Puncak · Lintasan Akhir!',
      liveText: `Memasuki fase akhir! ${leader} memimpin ketat dibayangi ${second}!`,
      analystText: 'Di sini stamina sejati dan jurus spesial setiap hewan diuji habis-habisan!',
    };
  }
  return {
    mood: 'lead_change',
    banner: 'Pergantian Pemimpin Balapan!',
    liveText: `${leader} mengambil alih posisi terdepan! ${second} terus menempel!`,
    analystText: `Sisa ${remainingMeters}m menuju garis finish di tengah layar ke-${trackScreens}.`,
  };
}

export function getSkillMessage(
  actorId: AnimalId,
  playerId: AnimalId,
  isSolo = false,
): BroadcastMessage {
  const spec = ANIMAL_BY_ID[actorId];
  const label = labelAnimal(actorId, playerId, isSolo);
  return {
    mood: 'happening',
    banner: 'Jurus Spesial Aktif!',
    liveText: `${label} mengaktifkan ${spec.skillName}! Melesat seperti roket!`,
    analystText: `${spec.skillDesc} — lawan di sekitar langsung kewalahan mengejar!`,
  };
}

export function getDopingMessage(
  actorId: AnimalId,
  playerId: AnimalId,
  duration: number,
): BroadcastMessage {
  const isAi = actorId !== playerId;
  const label = labelAnimal(actorId, playerId);
  if (isAi) {
    return {
      mood: 'climax',
      banner: `AI HARD · Doping ${duration} Detik!`,
      liveText: `AWAS! ${label} (AI) mengaktifkan Doping Daya Ledak ${duration} detik untuk menyalip!`,
      analystText: `AI memakai strategi doping ${duration} detik demi mengejar dan mengalahkan Pemain 1!`,
    };
  }
  return {
    mood: 'climax',
    banner: `Doping Daya Ledak 5× (${duration} Detik)!`,
    liveText: `${label} mengaktifkan Doping Daya Ledak ${duration} detik! Kecepatan melesat 5× lipat!`,
    analystText: `Akselerasi penuh selama ${duration} detik penuh — lawan langsung tertinggal di belakang!`,
  };
}

export function getPowerNapMessage(actorId: AnimalId, playerId: AnimalId): BroadcastMessage {
  const label = labelAnimal(actorId, playerId);
  return {
    mood: 'happening',
    banner: 'Kejadian Unik di Lintasan!',
    liveText: `${label} mendadak tidur siang singkat di tengah lintasan!`,
    analystText: 'Strategi nekat! Tidur kilat ini memulihkan stamina penuh sebelum melesat lagi.',
  };
}

export function getNapWakeMessage(actorId: AnimalId, playerId: AnimalId): BroadcastMessage {
  const label = labelAnimal(actorId, playerId);
  return {
    mood: 'happening',
    banner: 'Bangun & Langsung Ngebut!',
    liveText: `${label} terbangun segar dan langsung tancap gas mengejar ketertinggalan!`,
    analystText: 'Stamina terisi penuh! Awas lonjakan mendadak dari belakang!',
  };
}

export function getFinalStretchMessage(
  leaderId: AnimalId,
  playerId: AnimalId,
  trackScreens = 5,
  isSolo = false,
): BroadcastMessage {
  const leader = labelAnimal(leaderId, playerId, isSolo);
  return {
    mood: 'climax',
    banner: `Klimaks · Memasuki Layar Ke-${trackScreens}!`,
    liveText: `Garis FINISH di depan mata! ${leader} melesat menuju ruang finish!`,
    analystText: 'Semua pelari menghabiskan sisa tenaga terakhir! Siapa yang menyentuh garis dulu?',
  };
}

export function getPhotoFinishMessage(
  firstId: AnimalId,
  secondId: AnimalId,
  playerId: AnimalId,
  isSolo = false,
): BroadcastMessage {
  const first = labelAnimal(firstId, playerId, isSolo);
  const second = labelAnimal(secondId, playerId, isSolo);
  return {
    mood: 'climax',
    banner: 'Klimaks · Duel Ketat Foto Finish!',
    liveText: `Finish super ketat! ${first} atau ${second}?! Masuk tayangan lambat!`,
    analystText: 'Hampir bersamaan secara kasat mata! Kita pastikan lewat kamera Foto Finish!',
  };
}

export function getFinishWinnerMessage(
  winnerId: AnimalId,
  playerId: AnimalId,
  wasPhotoFinish: boolean,
  isSolo = false,
): BroadcastMessage {
  const winner = labelAnimal(winnerId, playerId, isSolo);
  if (wasPhotoFinish) {
    return {
      mood: 'finish',
      banner: 'Hasil Resmi Foto Finish!',
      liveText: `GOAL! Juara 1 adalah ${winner} dengan selisih tipis yang dramatis!`,
      analystText: 'Semua hewan kini beristirahat di area finish setengah layar. Balapan spektakuler!',
    };
  }
  return {
    mood: 'finish',
    banner: isSolo ? 'Finish · Hasil Duel Solo 1v1!' : 'Finish · Penentuan Juara!',
    liveText: `GOAL! Juara 1 diraih ${winner} dengan kemenangan meyakinkan!`,
    analystText: isSolo
      ? 'Duel 1v1 selesai! Lawan putih polos tidak memiliki catatan rekor permainan.'
      : 'Melintasi garis finish dengan penuh gaya dan meluncur masuk ke area finish!',
  };
}

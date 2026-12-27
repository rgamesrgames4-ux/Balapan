import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Sun,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import stadiumBg from '../assets/images/home_stadium_bg_1798367251299.jpg';
import {
  DEFAULT_PLAYER_NAME,
  sanitizeBrightness,
  sanitizePlayerName,
  sanitizeVolume,
} from '../game/storage';

interface SettingsScreenProps {
  playerName: string;
  brightness: number;
  volume: number;
  coins: number;
  onUpdateSettings: (next: {
    playerName: string;
    brightness: number;
    volume: number;
  }) => void;
  onTestSound: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  playerName,
  brightness,
  volume,
  coins,
  onUpdateSettings,
  onTestSound,
  onBack,
}: SettingsScreenProps) {
  const [nameInput, setNameInput] = useState(playerName);
  const [brightnessVal, setBrightnessVal] = useState(brightness);
  const [volumeVal, setVolumeVal] = useState(volume);
  const [savedNotice, setSavedNotice] = useState(false);

  const commit = (nextName: string, nextBrightness: number, nextVolume: number) => {
    onUpdateSettings({
      playerName: sanitizePlayerName(nextName),
      brightness: sanitizeBrightness(nextBrightness),
      volume: sanitizeVolume(nextVolume),
    });
  };

  const handleBrightnessChange = (val: number) => {
    const safe = sanitizeBrightness(val);
    setBrightnessVal(safe);
    commit(nameInput, safe, volumeVal);
  };

  const handleVolumeChange = (val: number) => {
    const safe = sanitizeVolume(val);
    setVolumeVal(safe);
    commit(nameInput, brightnessVal, safe);
  };

  const handleSaveAndBack = () => {
    const safeName = sanitizePlayerName(nameInput);
    setNameInput(safeName);
    commit(safeName, brightnessVal, volumeVal);
    setSavedNotice(true);
    onTestSound();
    onBack();
  };

  const previewName = nameInput.trim().slice(0, 18) || DEFAULT_PLAYER_NAME;

  return (
    <div
      data-testid="settings-screen"
      className="fixed inset-0 z-30 flex flex-col justify-between px-3 py-3 sm:p-6 overflow-y-auto bg-[#18151E]"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Game Balapan Hewan"
    >
      {/* Dimmed Cartoon Stadium Background */}
      <img
        src={stadiumBg}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover object-center opacity-25 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[#18151E]/82 pointer-events-none"
      />

      {/* Top Header */}
      <div className="relative z-10 w-full max-w-md mx-auto flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          data-testid="settings-back-btn"
          onClick={onBack}
          className="h-9 px-3 rounded-xl bg-[#2B2538] hover:bg-[#3A324B] text-white border-2 border-[#4F4469] font-display text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Kembali</span>
        </button>

        <h1 className="font-display text-base sm:text-lg font-black text-white tracking-wide whitespace-nowrap">
          SETTINGS
        </h1>

        <div className="w-20 shrink-0" aria-hidden="true" />
      </div>

      {/* Main Settings Card */}
      <div className="relative z-10 w-full max-w-md mx-auto my-3 rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-4 sm:p-5 space-y-5 shadow-2xl">
        {/* 1. Nama Pemain */}
        <div>
          <label
            htmlFor="player-name-input"
            className="flex items-center gap-2 font-display text-sm font-black text-white"
          >
            <User className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span>Nama Pemain</span>
          </label>
          <input
            id="player-name-input"
            data-testid="settings-name-input"
            type="text"
            maxLength={18}
            value={nameInput}
            onChange={(e) => {
              const val = e.target.value;
              setNameInput(val);
              commit(val, brightnessVal, volumeVal);
            }}
            placeholder="Masukkan nama pemain..."
            className="mt-2 w-full h-11 px-3.5 rounded-xl bg-[#181420] border-2 border-[#4F4469] focus:border-[#FACC15] focus:outline-none text-white font-display text-sm font-extrabold placeholder:text-[#7C7096]"
          />

          {/* Live Preview of how Name sits next to Koin below Balapan Hewan */}
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#C4B8D9]">
            <span>Tampilan di layar game:</span>
            <div className="inline-flex items-center gap-1.5">
              <span className="font-display font-black text-white">
                {previewName}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#181420] border border-[#FACC15] font-mono-num text-[10.5px] font-extrabold text-[#FACC15]">
                Koin: {Math.round(coins)}
              </span>
            </div>
          </div>
        </div>

        <hr className="border-white/10" />

        {/* 2. Kecerahan Layar */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brightness-slider"
              className="flex items-center gap-2 font-display text-sm font-black text-white"
            >
              <Sun className="w-4 h-4 text-[#FACC15] shrink-0" />
              <span>Kecerahan Layar</span>
            </label>
            <span
              data-testid="settings-brightness-value"
              className="font-mono-num text-xs font-black text-[#FACC15]"
            >
              {brightnessVal}%
            </span>
          </div>

          <input
            id="brightness-slider"
            data-testid="settings-brightness-slider"
            type="range"
            min={50}
            max={130}
            step={5}
            value={brightnessVal}
            onChange={(e) => handleBrightnessChange(Number(e.target.value))}
            className="mt-2.5 w-full accent-[#FACC15] cursor-pointer"
          />

          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[
              { label: 'Redup 70%', value: 70 },
              { label: 'Normal 100%', value: 100 },
              { label: 'Terang 120%', value: 120 },
            ].map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => handleBrightnessChange(preset.value)}
                className={`h-8 rounded-lg font-display text-[10.5px] font-extrabold border cursor-pointer whitespace-nowrap ${
                  brightnessVal === preset.value
                    ? 'bg-[#FACC15] text-[#18151E] border-[#18151E]'
                    : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <hr className="border-white/10" />

        {/* 3. Volume Suara */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="volume-slider"
              className="flex items-center gap-2 font-display text-sm font-black text-white"
            >
              {volumeVal === 0 ? (
                <VolumeX className="w-4 h-4 text-[#FB7185] shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              )}
              <span>Volume Suara</span>
            </label>
            <span
              data-testid="settings-volume-value"
              className="font-mono-num text-xs font-black text-[#4ADE80]"
            >
              {volumeVal}%
            </span>
          </div>

          <input
            id="volume-slider"
            data-testid="settings-volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={volumeVal}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            onPointerUp={onTestSound}
            className="mt-2.5 w-full accent-[#22C55E] cursor-pointer"
          />

          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => handleVolumeChange(0)}
              className={`h-8 rounded-lg font-display text-[10.5px] font-extrabold border cursor-pointer whitespace-nowrap ${
                volumeVal === 0
                  ? 'bg-[#E11D48] text-white border-[#18151E]'
                  : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
              }`}
            >
              Senyap 0%
            </button>
            <button
              type="button"
              onClick={() => {
                handleVolumeChange(50);
                onTestSound();
              }}
              className={`h-8 rounded-lg font-display text-[10.5px] font-extrabold border cursor-pointer whitespace-nowrap ${
                volumeVal === 50
                  ? 'bg-[#22C55E] text-[#18151E] border-[#18151E]'
                  : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
              }`}
            >
              Sedang 50%
            </button>
            <button
              type="button"
              onClick={() => {
                handleVolumeChange(100);
                onTestSound();
              }}
              className={`h-8 rounded-lg font-display text-[10.5px] font-extrabold border cursor-pointer whitespace-nowrap ${
                volumeVal === 100
                  ? 'bg-[#22C55E] text-[#18151E] border-[#18151E]'
                  : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
              }`}
            >
              Penuh 100%
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Save CTA */}
      <div className="relative z-10 w-full max-w-md mx-auto shrink-0">
        <button
          type="button"
          data-testid="settings-save-btn"
          onClick={handleSaveAndBack}
          className="w-full py-3 px-4 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] active:translate-y-0.5 text-[#18151E] font-display text-sm sm:text-base font-black border-2 border-[#18151E] shadow-[0_3px_0_#18151E] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Check className="w-4 h-4 stroke-[3] shrink-0" />
          <span>{savedNotice ? 'Tersimpan!' : 'Simpan Pengaturan'}</span>
        </button>
      </div>
    </div>
  );
}

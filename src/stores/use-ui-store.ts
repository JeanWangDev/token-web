"use client";

import { create } from "zustand";

export type Skin = "jade" | "indigo" | "amber" | "rose";

export const SKINS: { code: Skin; zh: string; en: string; hex: string }[] = [
  { code: "jade", zh: "翡翠", en: "Jade", hex: "#0f8f84" },
  { code: "indigo", zh: "曜蓝", en: "Indigo", hex: "#4f56e0" },
  { code: "amber", zh: "琥珀", en: "Amber", hex: "#d97a10" },
  { code: "rose", zh: "绯樱", en: "Rose", hex: "#d8446f" },
];

type UiState = {
  skin: Skin;
  setSkin: (s: Skin) => void;
  apply: (s: Skin) => void;
};

const KEY = "app.skin";

export const useUiStore = create<UiState>((set) => ({
  skin: "jade",
  setSkin: (skin) => {
    localStorage.setItem(KEY, skin);
    document.documentElement.setAttribute("data-accent", skin);
    set({ skin });
  },
  apply: (skin) => {
    document.documentElement.setAttribute("data-accent", skin);
    set({ skin });
  },
}));

/** 首屏水合：读取本地皮肤并挂到 <html data-accent> */
export function hydrateSkin() {
  const saved = (localStorage.getItem(KEY) as Skin | null) ?? "jade";
  const valid: Skin[] = ["jade", "indigo", "amber", "rose"];
  const skin = valid.includes(saved) ? saved : "jade";
  document.documentElement.setAttribute("data-accent", skin);
  useUiStore.setState({ skin });
}

"use client";
import dynamic from "next/dynamic";

//Preventing the SSR for Game ocmponent, and Avoid local storage cause errors
const GameClient = dynamic(() => import("./Game"), {
  ssr: false,
  loading: () => <h3>載入中...</h3>,
});

export default GameClient;

"use client";
import { useShop } from "./store";
import { BouquetStudio } from "./bouquet-studio/BouquetStudio";

export function CustomStudio({ piece }: { piece: string }) {
  const { data, ready, loadingError, refresh } = useShop();
  return (
    <BouquetStudio
      piece={piece}
      profile={data.user ?? undefined}
      ready={ready}
      connectionError={loadingError}
      reconnect={refresh}
    />
  );
}

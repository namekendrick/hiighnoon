import { notFound } from "next/navigation";

import { APP_NAME } from "@workspace/config";

import { ComingSoon } from "@/features/games/components/coming-soon";
import { comingSoonGame, GAMES } from "@/features/games/lib/registry";

// Only a coming-soon game has a page here: any other slug is a 404 without
// rendering. A live game's path stays a 404 until its own page takes it over,
// so a game goes live in the same change that adds its page.
export const dynamicParams = false;

export function generateStaticParams() {
  return GAMES.filter((game) => comingSoonGame(game.slug)).map((game) => ({
    slug: game.slug,
  }));
}

/**
 * @param {{ params: Promise<{ slug: string }> }} props
 */
export async function generateMetadata({ params }) {
  const game = await comingSoonGameAt(params);

  return { title: `${game.name} — Coming soon · ${APP_NAME}` };
}

/**
 * @param {{ params: Promise<{ slug: string }> }} props
 */
export default async function ComingSoonPage({ params }) {
  return <ComingSoon game={await comingSoonGameAt(params)} />;
}

/**
 * @param {Promise<{ slug: string }>} params
 */
async function comingSoonGameAt(params) {
  const game = comingSoonGame((await params).slug);
  if (!game) notFound();
  return game;
}

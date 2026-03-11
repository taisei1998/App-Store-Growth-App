import { MarketIntelligenceProvider } from "@/types/provider";
import { AppfiguresProvider } from "./appfigures";
import { AppleRssProvider } from "./apple-rss";

const providers = new Map<string, MarketIntelligenceProvider>();

export function registerProvider(provider: MarketIntelligenceProvider): void {
  providers.set(provider.name, provider);
}

export function getProvider(name: string): MarketIntelligenceProvider | undefined {
  return providers.get(name);
}

export function getDefaultProvider(): MarketIntelligenceProvider {
  const defaultName = process.env.DEFAULT_PROVIDER || "apple_rss";
  const provider = providers.get(defaultName);
  if (!provider) {
    throw new Error(`Provider "${defaultName}" not registered`);
  }
  return provider;
}

export function getAllProviders(): MarketIntelligenceProvider[] {
  return Array.from(providers.values());
}

// Auto-register built-in providers
registerProvider(new AppfiguresProvider());
registerProvider(new AppleRssProvider());

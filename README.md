# Solana Long-Tail Market & DEX Observatory

**Live Analytics Dashboard:** https://driftwork-dev.github.io/solana-market-observatory/

Real-time Solana DEX market-share analytics, trending vs. newly created pool intelligence, volume-to-TVL capital efficiency rankings, and one-click CSV/JSON dataset exports for researchers, traders, and crypto media.

## How CoinGecko API Is Used
- **Solana DEX Directory (`/onchain/networks/solana/dexes`)**: Lists active Solana decentralized exchanges.
- **Trending Pools (`/onchain/networks/solana/trending_pools`) & New Pools (`/onchain/networks/solana/new_pools`)**: Aggregates real-time price changes, 24h volume, reserve TVL, and transaction activity across Raydium, Orca, Meteora, and PumpSwap.
- **Volume-to-TVL Turnover & Market Share Aggregation**: Computes live DEX volume dominance and pool fee-generation efficiency across the Solana long tail.

## How Solana Is Used
- **Live On-Chain Mint Authority Badges**: Verifies base token mint status directly against Solana Mainnet JSON-RPC (`getAccountInfo` `jsonParsed`) inside the analytics feed.

## Screenshots
![DEX Market Share & Efficiency](docs/screenshot-top.png)
![Trending & New Pools](docs/screenshot-pools.png)

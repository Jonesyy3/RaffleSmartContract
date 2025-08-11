import { HardhatUserConfig } from "hardhat/config"
import "@nomicfoundation/hardhat-toolbox"
import "@typechain/hardhat"
import "hardhat-deploy"
import "dotenv/config"

const SEPOLIA_RPC_URL =
  process.env.SEPOLIA_RPC_URL ||
  "https://eth-sepolia.g.alchemy.com/v2/L9uVdA22zThfBfkaKzrz4"
const PRIVATE_KEY =
  process.env.PRIVATE_KEY ||
  "a46b6840b935221b8d7b5c37ee84ed6f6b73b36dba716823755e307ef8cd2ddb"
const ETHERSCAN_API_KEY =
  process.env.ETHERSCAN_API_KEY || "9EKH7VPN4YXQ7QM8S4E1XB5DDPFZUZEI95"

const config: HardhatUserConfig = {
  solidity: "0.8.28",
  defaultNetwork: "hardhat",
  networks: {
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: [PRIVATE_KEY],
      chainId: 11155111,
    },
    localhost: {
      url: "http://127.0.0.1:8545/",
      chainId: 31337,
    },
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY,
  },
  typechain: {
    outDir: "typechain-types",
    target: "ethers-v6",
  },
  mocha: {
    timeout: 900000, // 15 minutes
  },
}

export default config

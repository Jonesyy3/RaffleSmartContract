const fs = require("fs")
const path = require("path")
const hre = require("hardhat")

const FRONT_END_ADDRESSES_FILE =
  "../nextjs-raffle/app/constants/contractAddress.json"
const FRONT_END_ABI_FILE = "../nextjs-raffle/app/constants/abi.json"

module.exports = async function updateFrontend() {
  if (!process.env.UPDATE_FRONTEND) return

  console.log("Updating frontend...")

  // Path to Hardhat artifact
  const artifactPath = path.join(
    __dirname,
    // "../artifacts/contracts/Raffle.sol/Raffle.json",
    "../ignition/deployments/chain-31337/artifacts/RaffleModule#Raffle.json",
  )
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"))

  // Path to Hardhat artifact
  const addressesPath = path.join(
    __dirname,
    // "../artifacts/contracts/Raffle.sol/Raffle.json",
    "../ignition/deployments/chain-31337/deployed_addresses.json",
  )
  const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf8"))

  // ABI
  fs.writeFileSync(FRONT_END_ABI_FILE, JSON.stringify(artifact.abi, null, 2))

  // Address
  const networkId = 31337
  const currentAddresses = JSON.parse(
    fs.readFileSync(FRONT_END_ADDRESSES_FILE, "utf8"),
  )
  const deployedAddress = addresses["RaffleModule#Raffle"]

  if (currentAddresses[networkId]) {
    if (!currentAddresses[networkId].includes(deployedAddress)) {
      currentAddresses[networkId].push(deployedAddress)
    }
  } else {
    currentAddresses[networkId] = [deployedAddress]
  }

  fs.writeFileSync(
    FRONT_END_ADDRESSES_FILE,
    JSON.stringify(currentAddresses, null, 2),
  )
  console.log("Frontend updated!")
}

if (require.main === module) {
  module.exports().catch((error) => {
    console.error(error)
    process.exit(1)
  })
}

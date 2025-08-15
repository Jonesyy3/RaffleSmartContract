import { Contract, ContractTransactionReceipt } from "ethers"

const { ethers } = require("hardhat")

async function main() {
  const [deployer] = await ethers.getSigners()

  const raffleAddress = "0x1fA02b2d6A771842690194Cf62D91bdd92BfE28d"
  const vrfMockAddress = "0x5081a39b8A5f0E35a8D959395a630b68B74Dd30f"

  const raffleAbi =
    require("../ignition/deployments/chain-31337/artifacts/RaffleModule#Raffle.json").abi
  const vrfAbi =
    require("../ignition/deployments/chain-31337/artifacts/RaffleModule#VRFCoordinatorV2_5Mock.json").abi

  const raffle = new ethers.Contract(raffleAddress, raffleAbi, deployer)
  const vrfMock = new ethers.Contract(vrfMockAddress, vrfAbi, deployer)

  // Add raffle as a consumer to the subscription
  const subId = await raffle.getSubscriptionId()
  await vrfMock.fundSubscription(subId, ethers.parseEther("10"))
  await vrfMock.addConsumer(subId, raffleAddress)

  console.log("Added raffle as consumer to VRF subscription:", subId.toString())

  // Perform upkeep (simulates Chainlink Keeper)
  const tx = await raffle.performUpkeep("0x")
  const receipt = await tx.wait()

  const events = getContractEvents(receipt, raffle as unknown as Contract)
  const requestedEvent = events.find((e) => e?.name === "RequestedRaffleWinner")
  const requestId = requestedEvent?.args.requestId
  console.log("Randomness requested, requestId:", requestId.toString())

  // Fulfill randomness manually using mock VRF
  await vrfMock.fulfillRandomWords(requestId, raffleAddress)
  console.log("Randomness fulfilled.")

  // Check winner
  const winner = await raffle.getRecentWinner()
  console.log("Winner picked:", winner)
}

function getContractEvents(
  receipt: ContractTransactionReceipt,
  contract: Contract,
) {
  return receipt.logs
    .map((log) => {
      try {
        return contract.interface.parseLog(log)
      } catch {
        return null
      }
    })
    .filter(
      (e): e is ReturnType<typeof contract.interface.parseLog> => e !== null,
    )
}

main().catch(console.error)

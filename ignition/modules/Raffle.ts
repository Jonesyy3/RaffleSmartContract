// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

import { buildModule } from "@nomicfoundation/hardhat-ignition/modules"
import { ethers, network } from "hardhat"
import { developmentChains, networkConfig } from "../../helper-hardhat.config"
import { ChainId } from "../../utils/types"

const VRF_SUB_FUND_AMOUNT = ethers.parseEther("20")
const BASE_FEE = ethers.parseEther("0.01")
const GAS_PRICE_LINK = 1
const WEI_PRICE_LINK = 1e15
const RaffleModule = buildModule("RaffleModule", (m) => {
  const chainId: ChainId = network.config.chainId as ChainId

  let isLocal = false
  if (developmentChains.includes(network.name)) {
    console.log("Local chain detected...")
    isLocal = true
  }

  let vrfCoordinator, mockCoordinator, subscriptionId

  if (isLocal) {
    // Deploy mock coordinator locally
    console.log("Starting deployment of mocks...")
    mockCoordinator = m.contract("VRFCoordinatorV2_5Mock", [
      BASE_FEE,
      GAS_PRICE_LINK,
      WEI_PRICE_LINK,
    ])

    const createSubCall = m.call(mockCoordinator, "createSubscription", [])

    subscriptionId = m.readEventArgument(
      createSubCall,
      "SubscriptionCreated",
      "subId",
    )

    m.call(mockCoordinator, "fundSubscription", [
      subscriptionId,
      VRF_SUB_FUND_AMOUNT,
    ])
    m.call(mockCoordinator, "fundSubscriptionWithNative", [subscriptionId], {
      value: VRF_SUB_FUND_AMOUNT,
    })

    vrfCoordinator = mockCoordinator
  } else {
    vrfCoordinator = networkConfig[chainId]["vrfCoordinatorV2Plus"]
    subscriptionId = networkConfig[chainId]["subscriptionId"]
  }

  const entranceFee = networkConfig[chainId]["entranceFee"]
  const gasLane = networkConfig[chainId]["gasLane"]
  const callbackGasLimit = networkConfig[chainId]["callbackGasLimit"]
  const interval = networkConfig[chainId]["interval"]

  // Step 1: Deploy contract with constructor param (VRF coordinator only)
  const Raffle = m.contract("Raffle", [vrfCoordinator])

  // Step 2: Call initializeRaffle() with config values
  m.call(Raffle, "initializeRaffle", [
    entranceFee,
    gasLane,
    subscriptionId,
    callbackGasLimit,
    interval,
  ])
  return {
    Raffle,
    ...(mockCoordinator ? { VRFCoordinatorV2_5Mock: mockCoordinator } : {}),
  } as const
})

export default RaffleModule

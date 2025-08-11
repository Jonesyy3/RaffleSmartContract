import { ethers } from "hardhat"

export const networkConfig = {
  11155111: {
    name: "sepolia",
    vrfCoordinatorV2Plus: "0x9DdfaCa8183c41ad55329BdeeD9F6A8d53168B1B", //"0x8103b0a8a00be2ddc778e6e7eaa21791cd364625",
    entranceFee: ethers.parseEther("0.01"),
    gasLane:
      "0x787d74caea10b2b357790d5b5247c2f63d1d91572a9846f780606e4d953677ae",
    subscriptionId:
      "10816986747054175347782289010240195603215920826196373101442223084731324909556",
    callbackGasLimit: "300000",
    interval: "60",
  },
  31337: {
    name: "hardhat",
    vrfCoordinatorV2Plus: "", // Not needed; we deploy our own mock
    entranceFee: ethers.parseEther("0.01"),
    gasLane:
      "0x474e34a077df58807dbe9c96d3c009b23b3c6d0cce433e59bbf5b34f823bc56c",
    subscriptionId: "", // Not needed; we create one dynamically
    callbackGasLimit: "500000",
    interval: "30",
  },
} as const

export const developmentChains = ["hardhat", "localhost"]

// import { ethers } from "hardhat"

// export const networkConfig = {
//   11155111: {
//     name: "sepolia",
//     vrfCoordinatorV2Plus: "0x8103b0a8a00be2ddc778e6e7eaa21791cd364625",
//     entranceFee: ethers.parseEther("0.01"),
//     gasLane:
//       "0x474e34a077df58807dbe9c96d3c009b23b3c6d0cce433e59bbf5b34f823bc56c",
//     subscriptionId: "0", //TODO
//     callbackGasLimit: "500000",
//     interval: "30",
//   },
//   31337: {
//     name: "hardhat",
//     vrfCoordinatorV2Plus: "",
//     entranceFee: ethers.parseEther("0.01"),
//     gasLane:
//       "0x474e34a077df58807dbe9c96d3c009b23b3c6d0cce433e59bbf5b34f823bc56c",
//     subscriptionId: "",
//     callbackGasLimit: "500000",
//     interval: "30",
//   },
// } as const

// export const developmentChains = ["hardhat", "localhost"]

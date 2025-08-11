import { ethers, ignition, network } from "hardhat"
import type { Raffle } from "../../typechain-types"
import RaffleModule from "../../ignition/modules/Raffle"
import { developmentChains } from "../../helper-hardhat.config"
import { assert, expect } from "chai"

developmentChains.includes(network.name)
  ? describe.skip
  : describe("Raffle (Ignition)", () => {
      let raffle: Raffle, raffleEntranceFee: bigint, interval: bigint

      beforeEach(async () => {
        const { Raffle } = await ignition.deploy(RaffleModule)
        raffle = Raffle as unknown as Raffle
        raffleEntranceFee = await raffle.getEntranceFee()
      })

      describe("fulfillRandomWords", () => {
        it("works with live chainlink keepers and chainlink VRF, we get a random winner", async () => {
          const startingTimestamp = await raffle.getLastTimestamp()
          const accounts = await ethers.getSigners()

          // Set up listener before event incase blockchain moves really fast
          await new Promise<void>(async (resolve, reject) => {
            try {
              raffle.once(raffle.filters.WinnerPicked(), async () => {
                console.log("Winner event has been fired")
                try {
                  const recentWinner = await raffle.getRecentWinner()
                  const raffleState = await raffle.getRaffleState()
                  const winnerEndingBalance = await ethers.provider.getBalance(
                    accounts[0],
                  )
                  const endingTimestamp = await raffle.getLastTimestamp()

                  await expect(raffle.getPlayer(0)).to.be.reverted
                  assert.equal(recentWinner.toString(), accounts[0].address)
                  assert.equal(raffleState.toString(), "0")
                  assert.equal(
                    winnerEndingBalance.toString(),
                    (winnerStartingBalance + raffleEntranceFee).toString(),
                  )

                  assert(endingTimestamp > startingTimestamp)
                  resolve()
                } catch (e) {
                  console.log(e)
                  reject(e)
                }
              })
              const tx = await raffle.enterRaffle({ value: raffleEntranceFee })
              await tx.wait(1)
              const winnerStartingBalance = await ethers.provider.getBalance(
                accounts[0],
              )
            } catch (e) {
              console.log("error", e)
            }
          })
        })
      })
    })

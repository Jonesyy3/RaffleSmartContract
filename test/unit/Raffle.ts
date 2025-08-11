// test/raffle.test.ts
import { ethers, ignition, network } from "hardhat"
import { Contract, ContractTransactionReceipt } from "ethers"
import { assert, expect } from "chai"

// Import the TypeChain-typed contract interface
import type { VRFCoordinatorV2_5Mock, Raffle } from "../../typechain-types"

// Import the Ignition module
import RaffleModule from "../../ignition/modules/Raffle"
import { developmentChains, networkConfig } from "../../helper-hardhat.config"
import { ChainId } from "../../utils/types"

!developmentChains.includes(network.name)
  ? describe.skip
  : describe("Raffle (Ignition)", () => {
      let raffle: Raffle,
        vrfCoordinatorV2_5Mock: VRFCoordinatorV2_5Mock,
        raffleEntranceFee: bigint,
        interval: bigint

      const chainId: ChainId = network.config.chainId as ChainId

      beforeEach(async () => {
        const { Raffle, VRFCoordinatorV2_5Mock } =
          await ignition.deploy(RaffleModule)
        raffle = Raffle as unknown as Raffle
        vrfCoordinatorV2_5Mock =
          VRFCoordinatorV2_5Mock as unknown as VRFCoordinatorV2_5Mock
        raffleEntranceFee = await raffle.getEntranceFee()
        interval = await raffle.getInterval()
        const subscriptionId = await raffle.getSubscriptionId()
        await vrfCoordinatorV2_5Mock.addConsumer(
          subscriptionId,
          await raffle.getAddress(),
        )
      })

      it("should have correct initialised values", async () => {
        const vrfCoordinator = await raffle.getVRFCoordinatorV2Plus()
        const requestConfirmations = await raffle.getRequestConfirmations()
        const raffleState = await raffle.getRaffleState()

        assert.equal(raffleState.toString(), "0")
        assert.equal(interval.toString(), networkConfig[chainId]["interval"])
        assert.equal(raffleEntranceFee, networkConfig[chainId]["entranceFee"])
        assert.equal(vrfCoordinator, await vrfCoordinatorV2_5Mock.getAddress())
        assert.equal(requestConfirmations.toString(), "3")
      })

      describe("enterRaffle", () => {
        it("Should allow a user to enter raffle", async () => {
          const [, player1] = await ethers.getSigners()
          const raffleAsPlayer = raffle.connect(player1)
          const txResponse = await raffleAsPlayer.enterRaffle({
            value: networkConfig[chainId]["entranceFee"],
          })
          await txResponse.wait(1)

          assert.equal(await raffle.getPlayer(0), player1.address)
        })

        it("Should allow multiple users to enter the raffle", async () => {
          const [deployer, player1] = await ethers.getSigners()
          const txResponseDeployer = await raffle.enterRaffle({
            value: raffleEntranceFee,
          })
          await txResponseDeployer.wait(1)

          const raffleAsPlayer = raffle.connect(player1)
          const txResponseP1 = await raffleAsPlayer.enterRaffle({
            value: raffleEntranceFee,
          })
          await txResponseP1.wait(1)

          assert.equal(await raffle.getPlayer(0), deployer.address)
          assert.equal(await raffle.getPlayer(1), player1.address)
        })

        it("Should not allow a user to enter with a value less than entry fee", async () => {
          await expect(raffle.enterRaffle()).to.be.revertedWithCustomError(
            raffle,
            "Raffle__NotEnoughEth",
          )
        })

        it("Should not allow a user to enter when raffle is calculating", async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })
          await network.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await network.provider.send("evm_mine", [])
          await raffle.performUpkeep("0x")
          await expect(
            raffle.enterRaffle({ value: raffleEntranceFee }),
          ).to.be.revertedWithCustomError(raffle, "Raffle__NotOpen")
        })

        it("Should emit event on enter", async () => {
          await expect(
            raffle.enterRaffle({ value: raffleEntranceFee }),
          ).to.emit(raffle, "RaffleEnter")
        })
      })

      describe("checkUpkeep", () => {
        it("returns false if people have not sent any eth", async () => {
          await ethers.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await ethers.provider.send("evm_mine", [])
          const [upkeepNeeded] = await raffle.checkUpkeep.staticCall("0x")

          assert(!upkeepNeeded)
        })

        it("returns false if raffle is calculating", async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })
          await ethers.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await ethers.provider.send("evm_mine", [])
          await raffle.performUpkeep("0x")
          const [upkeepNeeded] = await raffle.checkUpkeep.staticCall("0x")
          assert(await raffle.getRaffleState().toString(), "1")
          assert(!upkeepNeeded)
        })

        it("returns false if not enough time has passed", async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })

          await ethers.provider.send("evm_mine", [])
          const [upkeepNeeded] = await raffle.checkUpkeep.staticCall("0x")
          assert(!upkeepNeeded)
        })

        it("returns true if enough time has passed, player entered, has eth and is open", async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })
          await ethers.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await ethers.provider.send("evm_mine", [])
          const [upkeepNeeded] = await raffle.checkUpkeep.staticCall("0x")
          assert(upkeepNeeded)
        })
      })

      describe("performUpkeep", () => {
        it("should revert if checkUpkeep is false", async () => {
          const [upkeepNeeded] = await raffle.checkUpkeep.staticCall("0x")

          assert.equal(upkeepNeeded, false)
          await expect(
            raffle.performUpkeep.staticCall("0x"),
          ).to.be.revertedWithCustomError(raffle, "Raffle__UpkeepNotNeeded")
        })

        it("Should run when checkUpkeep is true", async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })
          await ethers.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await ethers.provider.send("evm_mine", [])

          const txResponse = await raffle.performUpkeep("0x")
          assert(txResponse)
        })

        it("Should update the raffle state, emit an event and call the vrf coordinator", async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })
          await ethers.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await ethers.provider.send("evm_mine", [])

          const tx = await raffle.performUpkeep("0x")
          const receipt = await tx.wait(1)
          if (!receipt) throw new Error("Transaction was dropped or not mined.")

          const events = getContractEvents(
            receipt,
            raffle as unknown as Contract,
          )
          const requestedEvent = events.find(
            (e) => e?.name === "RequestedRaffleWinner",
          )

          const raffleState = await raffle.getRaffleState()

          expect(
            Number(requestedEvent!.args.requestId.toString()),
          ).to.be.greaterThan(0)
          assert.equal(raffleState.toString(), "1")
        })
      })
      describe("fulfillRandomWords", () => {
        beforeEach(async () => {
          await raffle.enterRaffle({ value: raffleEntranceFee })
          await network.provider.send("evm_increaseTime", [
            Number(interval.toString()) + 1,
          ])
          await network.provider.send("evm_mine", [])
          const subscriptionId = await raffle.getSubscriptionId()
          await vrfCoordinatorV2_5Mock.fundSubscription(
            subscriptionId,
            ethers.parseEther("10"),
          )
        })

        it("can only be called after performUpkeep", async () => {
          await expect(
            vrfCoordinatorV2_5Mock.fulfillRandomWords(0, raffle.getAddress()),
          ).to.be.revertedWithCustomError(
            vrfCoordinatorV2_5Mock,
            "InvalidRequest",
          )
          await expect(
            vrfCoordinatorV2_5Mock.fulfillRandomWords(1, raffle.getAddress()),
          ).to.be.revertedWithCustomError(
            vrfCoordinatorV2_5Mock,
            "InvalidRequest",
          )
        })

        it("picks a winner, resets the lottery, sends money to winner", async () => {
          const additionalEntries = 3
          const startingAccountIndex = 1
          const accounts = await ethers.getSigners()
          const winnerPosition = 1

          for (
            let i = startingAccountIndex;
            i < startingAccountIndex + additionalEntries;
            i++
          ) {
            const accountConnectedRaffle = raffle.connect(accounts[i])
            await accountConnectedRaffle.enterRaffle({
              value: raffleEntranceFee,
            })
          }
          const winnerStartingBalance = await ethers.provider.getBalance(
            accounts[winnerPosition],
          )

          const startingTimestamp = await raffle.getLastTimestamp()
          await new Promise<void>(async (resolve, reject) => {
            raffle.once(raffle.filters.WinnerPicked(), async () => {
              try {
                const raffleState = await raffle.getRaffleState()
                const endingTimestamp = await raffle.getLastTimestamp()
                const numPlayers = await raffle.getNumberOfPlayers()
                const winnerEndingBalance = await ethers.provider.getBalance(
                  accounts[1],
                )

                assert.equal(numPlayers.toString(), "0")
                assert.equal(raffleState.toString(), "0")
                assert(endingTimestamp > startingTimestamp)
                assert.equal(
                  winnerEndingBalance.toString(),
                  (
                    winnerStartingBalance +
                    raffleEntranceFee * BigInt(additionalEntries) +
                    raffleEntranceFee
                  ).toString(),
                )
              } catch (e) {
                reject(e)
              }

              resolve()
            })
            const tx = await raffle.performUpkeep("0x")
            const txReciept = await tx.wait(1)

            if (!txReciept)
              throw new Error("Transaction was dropped or not mined.")

            const events = getContractEvents(
              txReciept,
              raffle as unknown as Contract,
            )
            const requestedEvent = events.find(
              (e) => e?.name === "RequestedRaffleWinner",
            )
            await vrfCoordinatorV2_5Mock.fulfillRandomWords(
              requestedEvent?.args.requestId,
              await raffle.getAddress(),
            )
          })
        })
      })
    })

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

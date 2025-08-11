// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {VRFConsumerBaseV2Plus} from "@chainlink/contracts/src/v0.8/vrf/dev/VRFConsumerBaseV2Plus.sol";
import {VRFV2PlusClient} from "@chainlink/contracts/src/v0.8/vrf/dev/libraries/VRFV2PlusClient.sol";
import {IVRFCoordinatorV2Plus} from "@chainlink/contracts/src/v0.8/vrf/dev/interfaces/IVRFCoordinatorV2Plus.sol";
import {AutomationCompatibleInterface} from "@chainlink/contracts/src/v0.8/automation/AutomationCompatible.sol";

// using VRFV2PlusClient for VRFV2PlusClient.RandomWordsRequest;
// Uncomment this line to use console.log
import "hardhat/console.sol";

error Raffle__NotEnoughEth();
error Raffle_TransferFailed();
error Raffle__NotOpen();
error Raffle__UpkeepNotNeeded(
  uint256 currentBalance,
  uint256 numPlayers,
  uint256 raffleState
);
error Raffle__AlreadyInitialized();

/**
 * @title A sample Raffle contract
 * @author Adam Jones
 * @notice This contract is for creating an untamperable decentralised smart contract
 * @dev This implements Chainlink VRF v2.5 and Chainlink automation
 */
contract Raffle is VRFConsumerBaseV2Plus, AutomationCompatibleInterface {
  /* Type declarations */
  enum RaffleState {
    OPEN,
    CALCULATING
  }

  // State variables
  uint256 private i_entranceFee;
  IVRFCoordinatorV2Plus private immutable i_vrfCoordinator;
  bytes32 private i_gasLane;
  uint256 private i_subscriptionId;
  uint32 private i_callbackGasLimit;
  address payable[] private s_players;
  uint16 private constant REQUEST_CONFIRMATIONS = 3;
  uint32 private constant NUM_WORDS = 1;

  // Lottery variables
  address private s_recentWinner;
  uint256 private s_lastTimestamp;
  RaffleState private s_raffleState;
  uint256 private i_interval;

  bool private s_initialized;

  // Events
  event RaffleEnter(address indexed player);
  event RequestedRaffleWinner(uint256 indexed requestId);
  event WinnerPicked(address indexed winner);

  event RequestedRaffleWinner1(string indexed requestId);
  event RequestedRaffleWinner2(string indexed requestId);
  event RequestedRaffleWinner3(string indexed requestId);
  event RequestedRaffleWinner4(string indexed requestId);
  event RequestedRaffleWinner5(string indexed requestId);
  event RequestedRaffleWinner6(string indexed requestId);

  /* Functions */

  /**
   * @notice Initializes the Raffle contract with Chainlink VRF coordinator address only
   * @dev Full setup is done through initializeRaffle() to support mock/testnet configs
   * @param vrfCoordinatorV2Plus The address of the Chainlink VRF Coordinator (v2.5).
   */
  constructor(
    address vrfCoordinatorV2Plus
  ) VRFConsumerBaseV2Plus(vrfCoordinatorV2Plus) {
    i_vrfCoordinator = IVRFCoordinatorV2Plus(vrfCoordinatorV2Plus);
  }

  /**
   * @notice Fully initializes the Raffle (can only be called once)
   * @dev Enables flexible config for local mocks vs. live deployments
   * @param entranceFee The minimum ETH amount required to enter the raffle.
   * @param gasLane The key hash (gas lane) used by the Chainlink oracle for requests.
   * @param subscriptionId The Chainlink VRF subscription ID that funds randomness requests.
   * @param callbackGasLimit The gas limit for the fulfillRandomWords callback.
   * @param interval The time interval (in seconds) between raffle draws.
   */
  function initializeRaffle(
    uint256 entranceFee,
    bytes32 gasLane,
    uint256 subscriptionId,
    uint32 callbackGasLimit,
    uint256 interval
  ) external {
    if (s_initialized) revert Raffle__AlreadyInitialized();
    s_initialized = true;

    i_entranceFee = entranceFee;
    i_gasLane = gasLane;
    i_subscriptionId = subscriptionId;
    i_callbackGasLimit = callbackGasLimit;
    i_interval = interval;
    s_raffleState = RaffleState.OPEN;
    s_lastTimestamp = block.timestamp;
  }

  /**
   * @notice Allows a user to enter the raffle by sending the required ETH.
   * @dev Reverts if the raffle is not open or if insufficient ETH is sent.
   *      The participant's address is added to the players array upon success.
   * @custom:event Emits {RaffleEnter} on successful entry.
   * @custom:error Raffle__NotEnoughEth if `msg.value` is less than the entrance fee.
   * @custom:error Raffle__NotOpen if the raffle state is not `OPEN`.
   */
  function enterRaffle() public payable {
    if (msg.value < i_entranceFee) {
      revert Raffle__NotEnoughEth();
    }
    if (s_raffleState != RaffleState.OPEN) {
      revert Raffle__NotOpen();
    }
    s_players.push(payable(msg.sender));
    // Emit events when we update but is not needed as the coordiantor
    // emits the request ID for us
    emit RaffleEnter(msg.sender);
  }

  /**
   * @dev This is the function that the chainLink keeper nodes call they look
   * for the 'upkeepNeeded' to return true.
   * The following should be true in order to return true:
   * 1. Our time interval should have passed
   * 2. The lottery should have at least 1 player and have some ETH
   * 3. Our subscription is funded with LINK
   * 4. The lottery should be in an "open" state
   *
   * @return upkeepNeeded fds
   * @return performData fds
   */
  function checkUpkeep(
    bytes memory /*checkData*/
  ) public view override returns (bool upkeepNeeded, bytes memory performData) {
    bool isOpen = s_raffleState == RaffleState.OPEN;
    bool timePassed = (block.timestamp - s_lastTimestamp) > i_interval;
    bool hasPlayers = s_players.length > 0;
    bool hasBalance = address(this).balance > 0;

    upkeepNeeded = isOpen && timePassed && hasPlayers && hasBalance;
    performData = bytes("");
  }

  function performUpkeep(bytes calldata /* performData */) external override {
    emit RequestedRaffleWinner1("calling perform");
    (bool upkeepNeeded, ) = checkUpkeep("");
    if (!upkeepNeeded) {
      emit RequestedRaffleWinner2("Reverting due to not needing upkeep");
      revert Raffle__UpkeepNotNeeded(
        address(this).balance,
        s_players.length,
        uint256(s_raffleState)
      );
    }
    emit RequestedRaffleWinner3("upkeep is needed");
    s_raffleState = RaffleState.CALCULATING;
    emit RequestedRaffleWinner4("change state to calculating");
    VRFV2PlusClient.RandomWordsRequest memory request = VRFV2PlusClient
      .RandomWordsRequest({
        keyHash: i_gasLane,
        subId: i_subscriptionId,
        requestConfirmations: REQUEST_CONFIRMATIONS,
        callbackGasLimit: i_callbackGasLimit,
        numWords: NUM_WORDS,
        extraArgs: VRFV2PlusClient._argsToBytes(
          VRFV2PlusClient.ExtraArgsV1({nativePayment: false})
        )
      });
    emit RequestedRaffleWinner5("created request");
    uint256 requestId = i_vrfCoordinator.requestRandomWords(request);

    emit RequestedRaffleWinner(requestId);
  }

  function fulfillRandomWords(
    uint256 /* requestId */,
    uint256[] calldata randomWords
  ) internal override {
    uint256 indexOfWinner = randomWords[0] % s_players.length;
    address payable recentWinner = s_players[indexOfWinner];
    s_recentWinner = recentWinner;
    s_raffleState = RaffleState.OPEN;
    s_players = new address payable[](0);
    s_lastTimestamp = block.timestamp;
    (bool success, ) = recentWinner.call{value: address(this).balance}("");
    if (!success) {
      console.log("we failed");
      revert Raffle_TransferFailed();
    }
    console.log("WE have emitted? the method");
    emit WinnerPicked(recentWinner);
  }

  /**
   * View / Pure Functions
   */

  function getEntranceFee() public view returns (uint256) {
    return i_entranceFee;
  }

  function getPlayer(uint256 index) public view returns (address) {
    return s_players[index];
  }

  function getRecentWinner() public view returns (address) {
    return s_recentWinner;
  }

  function getRaffleState() public view returns (RaffleState) {
    return s_raffleState;
  }

  function getNumWords() public pure returns (uint256) {
    return NUM_WORDS;
  }

  function getNumberOfPlayers() public view returns (uint256) {
    return s_players.length;
  }

  function getLastTimestamp() public view returns (uint256) {
    return s_lastTimestamp;
  }

  function getRequestConfirmations() public pure returns (uint256) {
    return REQUEST_CONFIRMATIONS;
  }

  function getInterval() public view returns (uint256) {
    return i_interval;
  }

  function getSubscriptionId() public view returns (uint256) {
    return i_subscriptionId;
  }

  function getVRFCoordinatorV2Plus()
    public
    view
    returns (IVRFCoordinatorV2Plus)
  {
    return i_vrfCoordinator;
  }
}

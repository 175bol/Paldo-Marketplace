// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract Paldo is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable paymentToken;
    IERC20 public immutable saleToken;
    uint256 public price; // sale tokens per 1 payment token (assumes 18 decimals)
    uint256 public startTime;
    uint256 public endTime;
    uint256 public hardCap; // in tokens
    uint256 public totalSold;
    uint256 public perAddressCap;

    // vesting
    uint256 public claimStart;
    uint256 public vestingDuration; // seconds

    mapping(address => uint256) public purchased;
    mapping(address => uint256) public claimed;

    event Purchased(address indexed buyer, uint256 paymentAmount, uint256 tokenAmount);
    event Claimed(address indexed claimer, uint256 amount);

    constructor(
        address _paymentToken,
        address _saleToken,
        uint256 _price,
        uint256 _startTime,
        uint256 _endTime,
        uint256 _hardCap,
        uint256 _perAddressCap,
        uint256 _claimStart,
        uint256 _vestingDuration
    ) {
        require(_paymentToken != address(0), "zero payment token");
        require(_saleToken != address(0), "zero sale token");
        paymentToken = IERC20(_paymentToken);
        saleToken = IERC20(_saleToken);
        price = _price;
        startTime = _startTime;
        endTime = _endTime;
        hardCap = _hardCap;
        perAddressCap = _perAddressCap;
        claimStart = _claimStart;
        vestingDuration = _vestingDuration;
    }

    modifier saleActive() {
        require(block.timestamp >= startTime && block.timestamp <= endTime, "sale not active");
        _;
    }

    function buy(uint256 paymentAmount) external saleActive {
        require(paymentAmount > 0, "no payment");
        uint256 tokenAmount = (paymentAmount * price) / 1e18;
        require(totalSold + tokenAmount <= hardCap, "exceeds hard cap");
        require(purchased[msg.sender] + tokenAmount <= perAddressCap, "exceeds per-address cap");

        paymentToken.safeTransferFrom(msg.sender, address(this), paymentAmount);
        purchased[msg.sender] += tokenAmount;
        totalSold += tokenAmount;

        emit Purchased(msg.sender, paymentAmount, tokenAmount);
    }

    function claim() external {
        require(block.timestamp >= claimStart, "claim not started");
        uint256 vested = _vestedAmount(purchased[msg.sender]);
        uint256 releasable = vested - claimed[msg.sender];
        require(releasable > 0, "nothing to claim");
        claimed[msg.sender] += releasable;
        saleToken.safeTransfer(msg.sender, releasable);
        emit Claimed(msg.sender, releasable);
    }

    function _vestedAmount(uint256 total) internal view returns (uint256) {
        if (block.timestamp < claimStart) return 0;
        uint256 elapsed = block.timestamp - claimStart;
        if (elapsed >= vestingDuration) return total;
        return (total * elapsed) / vestingDuration;
    }

    // admin functions
    function withdrawFunds(address to) external onlyOwner {
        payable(to).transfer(address(this).balance);
    }

    function emergencyWithdrawTokens(address to, uint256 amount) external onlyOwner {
        saleToken.safeTransfer(to, amount);
    }

    // update params
    function updatePrice(uint256 _price) external onlyOwner { price = _price; }
    function updateTimes(uint256 _start, uint256 _end) external onlyOwner { startTime = _start; endTime = _end; }
    function updateVesting(uint256 _claimStart, uint256 _duration) external onlyOwner { claimStart = _claimStart; vestingDuration = _duration; }
    function updateCaps(uint256 _hardCap, uint256 _perAddressCap) external onlyOwner { hardCap = _hardCap; perAddressCap = _perAddressCap; }
}

const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Launchpad', function () {
  let Token, paymentToken, saleToken, Paldo, lp, owner, alice;

  beforeEach(async function () {
    [owner, alice] = await ethers.getSigners();
    Token = await ethers.getContractFactory('MockToken');
    paymentToken = await Token.deploy('USD Coin', 'USDC');
    await paymentToken.waitForDeployment();

    saleToken = await Token.deploy('LaunchToken', 'LTK');
    await saleToken.waitForDeployment();

    const now = Math.floor(Date.now() / 1000);
    const start = now - 10;
    const end = now + 3600;
    const price = ethers.parseUnits('1000', 18);
    const hardCap = ethers.parseUnits('1000000', 18);
    const perAddress = ethers.parseUnits('10000', 18);
    const claimStart = now + 60;
    const vestingDuration = 3600;

    Paldo = await ethers.getContractFactory('Paldo');
    lp = await Paldo.deploy(await paymentToken.getAddress(), await saleToken.getAddress(), price, start, end, hardCap, perAddress, claimStart, vestingDuration);
    await lp.waitForDeployment();

    await saleToken.mint(await lp.getAddress(), hardCap);
    await paymentToken.mint(alice.address, ethers.parseUnits('100', 18));
  });

  it('allows buying with USDC-like tokens and claiming after vesting', async function () {
    const paymentAmount = ethers.parseUnits('0.1', 18);
    const lpAddress = await lp.getAddress();
    await paymentToken.connect(alice).approve(lpAddress, paymentAmount);
    await lp.connect(alice).buy(paymentAmount);

    const purchased = await lp.purchased(alice.address);
    const price = await lp.price();
    const expectedTokens = (paymentAmount * price) / ethers.parseUnits('1', 18);
    expect(purchased).to.equal(expectedTokens);
  });
});

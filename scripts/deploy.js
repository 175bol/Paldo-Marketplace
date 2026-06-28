const hre = require('hardhat');
require('dotenv').config();

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying with', deployer.address);

  const Token = await hre.ethers.getContractFactory('MockToken');
  const paymentToken = await Token.deploy('USD Coin', 'USDC');
  await paymentToken.waitForDeployment();
  console.log('Payment token deployed to:', await paymentToken.getAddress());

  const saleToken = await Token.deploy('LaunchToken', 'LTK');
  await saleToken.waitForDeployment();
  console.log('Sale token deployed to:', await saleToken.getAddress());

  // Configure example parameters -- edit as needed
  const now = Math.floor(Date.now() / 1000);
  const start = now + 60; // start in 1 minute
  const end = now + 3600; // 1 hour sale
  const price = hre.ethers.parseUnits('1000', 18); // 1000 tokens per 1 ETH
  const hardCap = hre.ethers.parseUnits('1000000', 18);
  const perAddress = hre.ethers.parseUnits('10000', 18);
  const claimStart = end + 60;
  const vestingDuration = 3600 * 24 * 30; // 30 days

  const Paldo = await hre.ethers.getContractFactory('Paldo');
  const lp = await Paldo.deploy(await paymentToken.getAddress(), await saleToken.getAddress(), price, start, end, hardCap, perAddress, claimStart, vestingDuration);
  await lp.waitForDeployment();
  console.log('Paldo deployed to:', await lp.getAddress());

  await saleToken.mint(await lp.getAddress(), hardCap);
  await paymentToken.mint(deployer.address, hre.ethers.parseUnits('1000000', 18));
  console.log('Minted', hardCap.toString(), 'sale tokens to Paldo');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

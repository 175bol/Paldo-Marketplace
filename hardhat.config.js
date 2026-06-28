require('dotenv').config({ override: true });
require('@nomicfoundation/hardhat-toolbox');

module.exports = {
  solidity: '0.8.20',
  networks: {
    arc: {
      url: process.env.ARC_RPC_URL || 'https://rpc.testnet.arc.network',
      chainId: process.env.ARC_CHAIN_ID ? parseInt(process.env.ARC_CHAIN_ID) : 5042002,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    }
  }
};

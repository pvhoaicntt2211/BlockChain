const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Load contract addresses
  const addresses = require('./abis/deployed-addresses-coston.json');
  
  const tokenAddress = addresses.token;
  const treasuryAddress = addresses.treasury;
  
  console.log("Token address:", tokenAddress);
  console.log("Treasury address:", treasuryAddress);

  // Get contracts
  const token = await ethers.getContractAt("GovernanceToken", tokenAddress);
  const treasury = await ethers.getContractAt("Treasury", treasuryAddress);

  // Check balances before
  const balanceBefore = await deployer.getBalance();
  const tokenBalanceBefore = await token.balanceOf(deployer.address);
  const treasuryBalanceBefore = await ethers.provider.getBalance(treasuryAddress);
  
  console.log("\n=== BEFORE ===");
  console.log("Account CFLR:", ethers.utils.formatEther(balanceBefore));
  console.log("Account tokens:", ethers.utils.formatUnits(tokenBalanceBefore, 18));
  console.log("Treasury CFLR:", ethers.utils.formatEther(treasuryBalanceBefore));

  // Buy tokens
  console.log("\n=== BUYING 100 TOKENS (0.1 CFLR) ===");
  const buyAmount = ethers.utils.parseEther("0.1");
  
  try {
    const tx = await token.buyTokens({ value: buyAmount });
    console.log("Transaction sent:", tx.hash);
    const receipt = await tx.wait();
    console.log("Transaction confirmed in block:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());
  } catch (error) {
    console.error("Buy failed:", error.message);
    return;
  }

  // Check balances after
  const balanceAfter = await deployer.getBalance();
  const tokenBalanceAfter = await token.balanceOf(deployer.address);
  const treasuryBalanceAfter = await ethers.provider.getBalance(treasuryAddress);
  
  console.log("\n=== AFTER ===");
  console.log("Account CFLR:", ethers.utils.formatEther(balanceAfter));
  console.log("Account tokens:", ethers.utils.formatUnits(tokenBalanceAfter, 18));
  console.log("Treasury CFLR:", ethers.utils.formatEther(treasuryBalanceAfter));
  
  console.log("\n=== CHANGES ===");
  console.log("CFLR spent:", ethers.utils.formatEther(balanceBefore.sub(balanceAfter)));
  console.log("Tokens received:", ethers.utils.formatUnits(tokenBalanceAfter.sub(tokenBalanceBefore), 18));
  console.log("Treasury received:", ethers.utils.formatEther(treasuryBalanceAfter.sub(treasuryBalanceBefore)));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

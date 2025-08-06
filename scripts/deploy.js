const { ethers } = require("hardhat");

async function main() {
  console.log("Starting USA Presidential Election deployment...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  // Get account balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Deploy GovernanceToken (Voting Tokens)
  console.log("\nDeploying GovernanceToken...");
  const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
  const governanceToken = await GovernanceToken.deploy();
  await governanceToken.waitForDeployment();

  const governanceTokenAddress = await governanceToken.getAddress();
  console.log("GovernanceToken deployed to:", governanceTokenAddress);

  // Deploy USAPresidentialElection
  console.log("\nDeploying USAPresidentialElection...");
  const USAPresidentialElection = await ethers.getContractFactory("USAPresidentialElection");
  const election = await USAPresidentialElection.deploy(governanceTokenAddress);
  await election.waitForDeployment();

  const electionAddress = await election.getAddress();
  console.log("USAPresidentialElection deployed to:", electionAddress);

  // Define test accounts (Hardhat default accounts)
  const testAccounts = [
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Account #0 - deployer
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Account #1
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Account #2
    "0x90F79bf6EB2c4f870365E785982E1f101E93b906", // Account #3
    "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", // Account #4
    "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", // Account #5
    "0x976EA74026E726554dB657fA54763abd0C3a0aa9", // Account #6
    "0x14dC79964da2C08b23698B3D3cc7Ca32193d9955", // Account #7
    "0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f", // Account #8
    "0xa0Ee7A142d267C1f36714E4a8F75612F20a79720", // Account #9
    "0xBcd4042DE499D14e55001CcbB24a551F3b954096"  // Account #10
  ];

  // Distribute voting tokens to all accounts
  console.log("\nDistributing voting tokens to test accounts...");
  
  for (let i = 0; i < testAccounts.length; i++) {
    const account = testAccounts[i];
    let tokenAmount;
    
    // Give everyone enough tokens to vote (representing different voter demographics)
    if (i === 0) {
      tokenAmount = ethers.parseEther("100000"); // Admin
    } else if (i <= 3) {
      tokenAmount = ethers.parseEther("1000"); // Heavy voters
    } else if (i <= 7) {
      tokenAmount = ethers.parseEther("500"); // Regular voters  
    } else {
      tokenAmount = ethers.parseEther("100"); // Light voters
    }
    
    await governanceToken.mint(account, tokenAmount);
    console.log(`Voter #${i + 1} (${account.slice(0, 6)}...${account.slice(-4)}): ${ethers.formatEther(tokenAmount)} votes`);
  }

  // Add presidential candidates
  console.log("\nAdding 2024 Presidential Candidates...");
  
  await election.addCandidate(
    "Donald Trump",
    "Republican",
    "Florida",
    "45th President of the United States (2017-2021). Business mogul and former reality TV host. Running on platform of America First policies."
  );
  console.log("✓ Added: Donald Trump (Republican)");

  await election.addCandidate(
    "Joe Biden",
    "Democrat",
    "Delaware", 
    "46th President of the United States (2021-present). Former Vice President under Barack Obama (2009-2017). Running on progressive policies."
  );
  console.log("✓ Added: Joe Biden (Democrat)");

  await election.addCandidate(
    "Robert F. Kennedy Jr.",
    "Independent",
    "New York",
    "Environmental lawyer and activist. Nephew of President John F. Kennedy. Running as independent candidate on anti-establishment platform."
  );
  console.log("✓ Added: Robert F. Kennedy Jr. (Independent)");

  await election.addCandidate(
    "Vivek Ramaswamy",
    "Republican",
    "Ohio",
    "Entrepreneur and biotech executive. First-generation American, youngest Republican candidate. Running on outsider business experience."
  );
  console.log("✓ Added: Vivek Ramaswamy (Republican)");

  // Start the election (14 days duration)
  await election.startElection(14);
  console.log("✓ Election started! Duration: 14 days");

  // Verify total token distribution
  console.log("\nVerifying token distribution...");
  let totalDistributed = 0n;
  for (const account of testAccounts) {
    const balance = await governanceToken.balanceOf(account);
    totalDistributed += balance;
  }
  
  const totalSupply = await governanceToken.totalSupply();
  console.log("Total voting tokens distributed:", ethers.formatEther(totalDistributed));
  console.log("Total supply:", ethers.formatEther(totalSupply));

  console.log("\n🇺🇸 === USA PRESIDENTIAL ELECTION 2024 DEPLOYED === 🇺🇸");
  console.log("GovernanceToken (Voting Power):", governanceTokenAddress);
  console.log("Presidential Election:", electionAddress);
  console.log("Network:", (await ethers.provider.getNetwork()).name);
  console.log("Admin/Deployer:", deployer.address);
  console.log("Election Status: ACTIVE for 14 days");
  console.log("Total Registered Voters:", testAccounts.length);
  console.log("Candidates:", 4);
  
  // Save deployment addresses
  const fs = require("fs");
  const network = await ethers.provider.getNetwork();
  const deploymentInfo = {
    network: network.name,
    chainId: Number(network.chainId),
    governanceToken: governanceTokenAddress,
    election: electionAddress,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    electionType: "USA Presidential Election 2024"
  };

  fs.writeFileSync(
    "./deployment.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("Deployment info saved to deployment.json");

  console.log("\n🗳️ Ready to vote! Connect MetaMask and start the election!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DAO Voting System", function () {
  let governanceToken, daoVoting;
  let owner, addr1, addr2, addr3;

  beforeEach(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    // Deploy GovernanceToken
    const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
    governanceToken = await GovernanceToken.deploy();
    await governanceToken.waitForDeployment();

    // Deploy DAOVoting
    const DAOVoting = await ethers.getContractFactory("DAOVoting");
    daoVoting = await DAOVoting.deploy(await governanceToken.getAddress());
    await daoVoting.waitForDeployment();

    // Mint tokens for testing
    await governanceToken.mint(addr1.address, ethers.parseEther("1000"));
    await governanceToken.mint(addr2.address, ethers.parseEther("500"));
    await governanceToken.mint(addr3.address, ethers.parseEther("200"));
  });

  describe("GovernanceToken", function () {
    it("Should have correct initial supply", async function () {
      const totalSupply = await governanceToken.totalSupply();
      expect(totalSupply).to.equal(ethers.parseEther("1000000"));
    });

    it("Should allow owner to mint tokens", async function () {
      const mintAmount = ethers.parseEther("100");
      await governanceToken.mint(addr1.address, mintAmount);
      
      const balance = await governanceToken.balanceOf(addr1.address);
      expect(balance).to.equal(ethers.parseEther("1100"));
    });

    it("Should return correct voting power", async function () {
      const votingPower = await governanceToken.getVotingPower(addr1.address);
      expect(votingPower).to.equal(ethers.parseEther("1000"));
    });
  });

  describe("DAOVoting", function () {
    describe("Proposal Creation", function () {
      it("Should allow token holders to create proposals", async function () {
        const title = "Test Proposal";
        const description = "This is a test proposal";
        const options = ["Option A", "Option B"];

        await expect(
          daoVoting.connect(addr1).createProposal(title, description, options)
        ).to.emit(daoVoting, "ProposalCreated");

        const proposal = await daoVoting.getProposal(0);
        expect(proposal.title).to.equal(title);
        expect(proposal.description).to.equal(description);
        expect(proposal.proposer).to.equal(addr1.address);
      });

      it("Should reject proposal creation from non-token holders", async function () {
        const title = "Test Proposal";
        const description = "This is a test proposal";
        const options = ["Option A", "Option B"];

        const [, , , , addr4] = await ethers.getSigners();
        
        await expect(
          daoVoting.connect(addr4).createProposal(title, description, options)
        ).to.be.revertedWith("Must hold governance tokens");
      });

      it("Should reject proposals with insufficient minimum tokens", async function () {
        // Set minimum tokens to propose higher than addr3's balance
        await daoVoting.setMinimumTokensToPropose(ethers.parseEther("300"));

        const title = "Test Proposal";
        const description = "This is a test proposal";
        const options = ["Option A", "Option B"];

        await expect(
          daoVoting.connect(addr3).createProposal(title, description, options)
        ).to.be.revertedWith("Insufficient tokens to create proposal");
      });

      it("Should validate proposal parameters", async function () {
        await expect(
          daoVoting.connect(addr1).createProposal("", "description", ["A", "B"])
        ).to.be.revertedWith("Title cannot be empty");

        await expect(
          daoVoting.connect(addr1).createProposal("title", "", ["A", "B"])
        ).to.be.revertedWith("Description cannot be empty");

        await expect(
          daoVoting.connect(addr1).createProposal("title", "description", ["A"])
        ).to.be.revertedWith("Must have at least 2 options");
      });
    });

    describe("Voting", function () {
      beforeEach(async function () {
        const title = "Test Proposal";
        const description = "This is a test proposal";
        const options = ["Option A", "Option B", "Option C"];
        
        await daoVoting.connect(addr1).createProposal(title, description, options);
      });

      it("Should allow token holders to vote", async function () {
        await expect(
          daoVoting.connect(addr1).vote(0, 0)
        ).to.emit(daoVoting, "VoteCast");

        const hasVoted = await daoVoting.hasUserVoted(0, addr1.address);
        expect(hasVoted).to.be.true;

        const userVote = await daoVoting.getUserVote(0, addr1.address);
        expect(userVote).to.equal(0);
      });

      it("Should prevent double voting", async function () {
        await daoVoting.connect(addr1).vote(0, 0);
        
        await expect(
          daoVoting.connect(addr1).vote(0, 1)
        ).to.be.revertedWith("Already voted on this proposal");
      });

      it("Should reject votes from non-token holders", async function () {
        const [, , , , addr4] = await ethers.getSigners();
        
        await expect(
          daoVoting.connect(addr4).vote(0, 0)
        ).to.be.revertedWith("Must hold governance tokens");
      });

      it("Should validate vote parameters", async function () {
        await expect(
          daoVoting.connect(addr1).vote(0, 5)
        ).to.be.revertedWith("Invalid option index");

        await expect(
          daoVoting.connect(addr1).vote(99, 0)
        ).to.be.revertedWith("Proposal does not exist");
      });

      it("Should count votes with correct weights", async function () {
        await daoVoting.connect(addr1).vote(0, 0); // 1000 tokens
        await daoVoting.connect(addr2).vote(0, 1); // 500 tokens
        await daoVoting.connect(addr3).vote(0, 0); // 200 tokens

        const voteCounts = await daoVoting.getProposalVoteCounts(0);
        expect(voteCounts[0]).to.equal(ethers.parseEther("1200")); // 1000 + 200
        expect(voteCounts[1]).to.equal(ethers.parseEther("500"));
        expect(voteCounts[2]).to.equal(ethers.parseEther("0"));
      });
    });

    describe("Proposal Execution", function () {
      beforeEach(async function () {
        const title = "Test Proposal";
        const description = "This is a test proposal";
        const options = ["Option A", "Option B"];
        
        await daoVoting.connect(addr1).createProposal(title, description, options);
        
        // Cast some votes
        await daoVoting.connect(addr1).vote(0, 0);
        await daoVoting.connect(addr2).vote(0, 1);
      });

      it("Should not execute before deadline", async function () {
        await expect(
          daoVoting.executeProposal(0)
        ).to.be.revertedWith("Voting period not ended");
      });

      it("Should execute after deadline and emit correct winner", async function () {
        // Fast forward time past deadline
        await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]); // 7 days + 1 second
        await ethers.provider.send("evm_mine");

        await expect(
          daoVoting.executeProposal(0)
        ).to.emit(daoVoting, "ProposalExecuted")
         .withArgs(0, 0); // Option A should win (1000 vs 500 votes)

        const proposal = await daoVoting.getProposal(0);
        expect(proposal.executed).to.be.true;
      });

      it("Should return correct winning option", async function () {
        // Fast forward time past deadline
        await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
        await ethers.provider.send("evm_mine");

        const [winningOption, winningVotes] = await daoVoting.getWinningOption(0);
        expect(winningOption).to.equal(0);
        expect(winningVotes).to.equal(ethers.parseEther("1000"));
      });

      it("Should prevent re-execution", async function () {
        // Fast forward time past deadline
        await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
        await ethers.provider.send("evm_mine");

        await daoVoting.executeProposal(0);
        
        await expect(
          daoVoting.executeProposal(0)
        ).to.be.revertedWith("Proposal already executed");
      });
    });

    describe("Admin Functions", function () {
      it("Should allow owner to set minimum tokens to propose", async function () {
        const newMinimum = ethers.parseEther("500");
        await daoVoting.setMinimumTokensToPropose(newMinimum);
        
        expect(await daoVoting.minimumTokensToPropose()).to.equal(newMinimum);
      });

      it("Should allow owner to set proposal duration", async function () {
        const newDuration = 14 * 24 * 60 * 60; // 14 days
        await daoVoting.setProposalDuration(newDuration);
        
        expect(await daoVoting.proposalDuration()).to.equal(newDuration);
      });

      it("Should reject admin functions from non-owners", async function () {
        await expect(
          daoVoting.connect(addr1).setMinimumTokensToPropose(ethers.parseEther("500"))
        ).to.be.revertedWithCustomError(daoVoting, "OwnableUnauthorizedAccount");
      });
    });
  });
});
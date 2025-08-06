// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./GovernanceToken.sol";

contract SimpleVoting is ReentrancyGuard, Ownable {
    GovernanceToken public governanceToken;
    
    struct Proposal {
        string title;
        string description;
        string[] options;
        mapping(uint256 => uint256) voteCounts; // optionIndex => voteCount
        mapping(address => bool) hasVoted;
        mapping(address => uint256) voterChoice;
        uint256 deadline;
        uint256 totalVotes;
        bool active;
    }
    
    mapping(uint256 => Proposal) public proposals;
    uint256 public proposalCount;
    
    event VoteCast(
        uint256 indexed proposalId,
        address indexed voter,
        uint256 optionIndex,
        uint256 votingPower
    );
    
    event ProposalActivated(uint256 indexed proposalId, string title);
    event ProposalDeactivated(uint256 indexed proposalId);
    
    constructor(address _governanceToken) Ownable(msg.sender) {
        governanceToken = GovernanceToken(_governanceToken);
    }
    
    modifier onlyTokenHolder() {
        require(governanceToken.balanceOf(msg.sender) > 0, "Must hold governance tokens");
        _;
    }
    
    modifier proposalExists(uint256 _proposalId) {
        require(_proposalId < proposalCount, "Proposal does not exist");
        _;
    }
    
    // Only owner can create proposals (admin function)
    function createProposal(
        string memory _title,
        string memory _description,
        string[] memory _options,
        uint256 _durationDays
    ) external onlyOwner {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(_options.length >= 2, "Must have at least 2 options");
        require(_options.length <= 5, "Maximum 5 options allowed");
        require(_durationDays >= 1 && _durationDays <= 30, "Duration must be 1-30 days");
        
        uint256 proposalId = proposalCount++;
        Proposal storage newProposal = proposals[proposalId];
        
        newProposal.title = _title;
        newProposal.description = _description;
        newProposal.options = _options;
        newProposal.deadline = block.timestamp + (_durationDays * 1 days);
        newProposal.active = true;
        
        emit ProposalActivated(proposalId, _title);
    }
    
    // Simple voting function
    function vote(uint256 _proposalId, uint256 _optionIndex) 
        external 
        onlyTokenHolder 
        proposalExists(_proposalId) 
        nonReentrant 
    {
        Proposal storage proposal = proposals[_proposalId];
        
        require(proposal.active, "Proposal is not active");
        require(block.timestamp < proposal.deadline, "Voting period has ended");
        require(!proposal.hasVoted[msg.sender], "Already voted on this proposal");
        require(_optionIndex < proposal.options.length, "Invalid option index");
        
        uint256 votingPower = governanceToken.balanceOf(msg.sender);
        require(votingPower > 0, "No voting power");
        
        proposal.hasVoted[msg.sender] = true;
        proposal.voterChoice[msg.sender] = _optionIndex;
        proposal.voteCounts[_optionIndex] += votingPower;
        proposal.totalVotes += votingPower;
        
        emit VoteCast(_proposalId, msg.sender, _optionIndex, votingPower);
    }
    
    // Get proposal basic info
    function getProposal(uint256 _proposalId) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (
            string memory title,
            string memory description,
            string[] memory options,
            uint256 deadline,
            uint256 totalVotes,
            bool active
        ) 
    {
        Proposal storage proposal = proposals[_proposalId];
        return (
            proposal.title,
            proposal.description,
            proposal.options,
            proposal.deadline,
            proposal.totalVotes,
            proposal.active
        );
    }
    
    // Get vote counts for a proposal
    function getVoteCounts(uint256 _proposalId) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (uint256[] memory) 
    {
        Proposal storage proposal = proposals[_proposalId];
        uint256[] memory voteCounts = new uint256[](proposal.options.length);
        
        for (uint256 i = 0; i < proposal.options.length; i++) {
            voteCounts[i] = proposal.voteCounts[i];
        }
        
        return voteCounts;
    }
    
    // Check if user has voted
    function hasUserVoted(uint256 _proposalId, address _user) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (bool) 
    {
        return proposals[_proposalId].hasVoted[_user];
    }
    
    // Get user's vote choice
    function getUserVote(uint256 _proposalId, address _user) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (uint256) 
    {
        require(proposals[_proposalId].hasVoted[_user], "User has not voted");
        return proposals[_proposalId].voterChoice[_user];
    }
    
    // Get winning option
    function getWinningOption(uint256 _proposalId) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (uint256 winningOption, uint256 winningVotes) 
    {
        Proposal storage proposal = proposals[_proposalId];
        
        winningOption = 0;
        winningVotes = proposal.voteCounts[0];
        
        for (uint256 i = 1; i < proposal.options.length; i++) {
            if (proposal.voteCounts[i] > winningVotes) {
                winningVotes = proposal.voteCounts[i];
                winningOption = i;
            }
        }
    }
    
    // Get all active proposals
    function getActiveProposals() external view returns (uint256[] memory) {
        uint256[] memory activeProposals = new uint256[](proposalCount);
        uint256 activeCount = 0;
        
        for (uint256 i = 0; i < proposalCount; i++) {
            if (proposals[i].active && block.timestamp < proposals[i].deadline) {
                activeProposals[activeCount] = i;
                activeCount++;
            }
        }
        
        // Resize array
        uint256[] memory result = new uint256[](activeCount);
        for (uint256 i = 0; i < activeCount; i++) {
            result[i] = activeProposals[i];
        }
        
        return result;
    }
    
    // Admin function to deactivate proposal
    function deactivateProposal(uint256 _proposalId) 
        external 
        onlyOwner 
        proposalExists(_proposalId) 
    {
        proposals[_proposalId].active = false;
        emit ProposalDeactivated(_proposalId);
    }
}
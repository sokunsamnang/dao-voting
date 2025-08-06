// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./GovernanceToken.sol";

contract DAOVoting is ReentrancyGuard, Ownable {
    GovernanceToken public governanceToken;
    
    struct Proposal {
        uint256 id;
        string title;
        string description;
        string[] options;
        mapping(uint256 => uint256) voteCounts; // optionIndex => voteCount
        mapping(address => bool) hasVoted;
        mapping(address => uint256) voterChoice;
        mapping(address => uint256) voterPower; // Track voting power used
        uint256 deadline;
        uint256 totalVotes;
        uint256 totalVoters;
        bool executed;
        address proposer;
        uint256 createdAt;
        uint256 quorumRequired;
        bool quorumReached;
    }
    
    mapping(uint256 => Proposal) public proposals;
    mapping(address => uint256[]) public userProposals; // Track user's created proposals
    mapping(address => uint256[]) public userVotes; // Track user's votes
    
    uint256 public proposalCount;
    uint256 public minimumTokensToPropose = 100 * 10**18; // 100 tokens minimum
    uint256 public proposalDuration = 7 days;
    uint256 public quorumPercentage = 10; // 10% of total supply needed for quorum
    uint256 public constant MAX_QUORUM_PERCENTAGE = 50; // Maximum 50% quorum
    uint256 public constant MIN_QUORUM_PERCENTAGE = 1; // Minimum 1% quorum
    
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        string title,
        string description,
        string[] options,
        uint256 deadline,
        uint256 quorumRequired
    );
    
    event VoteCast(
        uint256 indexed proposalId,
        address indexed voter,
        uint256 optionIndex,
        uint256 votingPower
    );
    
    event ProposalExecuted(uint256 indexed proposalId, uint256 winningOption, bool quorumReached);
    
    event QuorumReached(uint256 indexed proposalId, uint256 totalVotes, uint256 quorumRequired);
    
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
    
    function createProposal(
        string memory _title,
        string memory _description,
        string[] memory _options
    ) external onlyTokenHolder nonReentrant {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");
        require(_options.length >= 2, "Must have at least 2 options");
        require(_options.length <= 10, "Cannot have more than 10 options");
        require(
            governanceToken.balanceOf(msg.sender) >= minimumTokensToPropose,
            "Insufficient tokens to create proposal"
        );
        
        // Validate option strings
        for (uint256 i = 0; i < _options.length; i++) {
            require(bytes(_options[i]).length > 0, "Option cannot be empty");
            require(bytes(_options[i]).length <= 200, "Option too long");
        }
        
        uint256 proposalId = proposalCount++;
        Proposal storage newProposal = proposals[proposalId];
        
        // Calculate quorum requirement
        uint256 totalSupply = governanceToken.totalSupply();
        uint256 quorumRequired = (totalSupply * quorumPercentage) / 100;
        
        newProposal.id = proposalId;
        newProposal.title = _title;
        newProposal.description = _description;
        newProposal.options = _options;
        newProposal.deadline = block.timestamp + proposalDuration;
        newProposal.proposer = msg.sender;
        newProposal.createdAt = block.timestamp;
        newProposal.quorumRequired = quorumRequired;
        newProposal.quorumReached = false;
        
        // Track user's proposals
        userProposals[msg.sender].push(proposalId);
        
        emit ProposalCreated(
            proposalId,
            msg.sender,
            _title,
            _description,
            _options,
            newProposal.deadline,
            quorumRequired
        );
    }
    
    function vote(uint256 _proposalId, uint256 _optionIndex) 
        external 
        onlyTokenHolder 
        proposalExists(_proposalId) 
        nonReentrant 
    {
        Proposal storage proposal = proposals[_proposalId];
        
        require(block.timestamp < proposal.deadline, "Voting period has ended");
        require(!proposal.hasVoted[msg.sender], "Already voted on this proposal");
        require(_optionIndex < proposal.options.length, "Invalid option index");
        
        uint256 votingPower = governanceToken.getVotingPower(msg.sender);
        require(votingPower > 0, "No voting power");
        
        proposal.hasVoted[msg.sender] = true;
        proposal.voterChoice[msg.sender] = _optionIndex;
        proposal.voterPower[msg.sender] = votingPower;
        proposal.voteCounts[_optionIndex] += votingPower;
        proposal.totalVotes += votingPower;
        proposal.totalVoters += 1;
        
        // Check if quorum is reached
        if (!proposal.quorumReached && proposal.totalVotes >= proposal.quorumRequired) {
            proposal.quorumReached = true;
            emit QuorumReached(_proposalId, proposal.totalVotes, proposal.quorumRequired);
        }
        
        // Track user's votes
        userVotes[msg.sender].push(_proposalId);
        
        emit VoteCast(_proposalId, msg.sender, _optionIndex, votingPower);
    }
    
    function executeProposal(uint256 _proposalId) 
        external 
        proposalExists(_proposalId) 
        nonReentrant 
    {
        Proposal storage proposal = proposals[_proposalId];
        
        require(block.timestamp >= proposal.deadline, "Voting period not ended");
        require(!proposal.executed, "Proposal already executed");
        require(proposal.totalVotes > 0, "No votes cast");
        
        uint256 winningOption = 0;
        uint256 highestVotes = proposal.voteCounts[0];
        
        for (uint256 i = 1; i < proposal.options.length; i++) {
            if (proposal.voteCounts[i] > highestVotes) {
                highestVotes = proposal.voteCounts[i];
                winningOption = i;
            }
        }
        
        proposal.executed = true;
        
        emit ProposalExecuted(_proposalId, winningOption, proposal.quorumReached);
    }
    
    function getProposal(uint256 _proposalId) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (
            uint256 id,
            string memory title,
            string memory description,
            string[] memory options,
            uint256 deadline,
            uint256 totalVotes,
            bool executed,
            address proposer,
            uint256 createdAt
        ) 
    {
        Proposal storage proposal = proposals[_proposalId];
        return (
            proposal.id,
            proposal.title,
            proposal.description,
            proposal.options,
            proposal.deadline,
            proposal.totalVotes,
            proposal.executed,
            proposal.proposer,
            proposal.createdAt
        );
    }
    
    function getProposalVoteCounts(uint256 _proposalId) 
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
    
    function hasUserVoted(uint256 _proposalId, address _user) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (bool) 
    {
        return proposals[_proposalId].hasVoted[_user];
    }
    
    function getUserVote(uint256 _proposalId, address _user) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (uint256) 
    {
        require(proposals[_proposalId].hasVoted[_user], "User has not voted");
        return proposals[_proposalId].voterChoice[_user];
    }
    
    function setMinimumTokensToPropose(uint256 _amount) external onlyOwner {
        minimumTokensToPropose = _amount;
    }
    
    function setProposalDuration(uint256 _duration) external onlyOwner {
        require(_duration >= 1 hours, "Duration too short");
        require(_duration <= 30 days, "Duration too long");
        proposalDuration = _duration;
    }
    
    function setQuorumPercentage(uint256 _percentage) external onlyOwner {
        require(_percentage >= MIN_QUORUM_PERCENTAGE, "Quorum too low");
        require(_percentage <= MAX_QUORUM_PERCENTAGE, "Quorum too high");
        quorumPercentage = _percentage;
    }
    
    function getUserProposals(address _user) external view returns (uint256[] memory) {
        return userProposals[_user];
    }
    
    function getUserVotes(address _user) external view returns (uint256[] memory) {
        return userVotes[_user];
    }
    
    function getProposalDetails(uint256 _proposalId) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (
            uint256 id,
            string memory title,
            string memory description,
            string[] memory options,
            uint256 deadline,
            uint256 totalVotes,
            uint256 totalVoters,
            uint256 quorumRequired,
            bool quorumReached,
            bool executed,
            address proposer,
            uint256 createdAt
        ) 
    {
        Proposal storage proposal = proposals[_proposalId];
        return (
            proposal.id,
            proposal.title,
            proposal.description,
            proposal.options,
            proposal.deadline,
            proposal.totalVotes,
            proposal.totalVoters,
            proposal.quorumRequired,
            proposal.quorumReached,
            proposal.executed,
            proposal.proposer,
            proposal.createdAt
        );
    }
    
    function getVoterPower(uint256 _proposalId, address _voter) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (uint256) 
    {
        return proposals[_proposalId].voterPower[_voter];
    }
    
    function canPropose(address _user) external view returns (bool) {
        return governanceToken.balanceOf(_user) >= minimumTokensToPropose;
    }
    
    function getActiveProposals() external view returns (uint256[] memory) {
        uint256[] memory activeProposals = new uint256[](proposalCount);
        uint256 activeCount = 0;
        
        for (uint256 i = 0; i < proposalCount; i++) {
            if (block.timestamp < proposals[i].deadline && !proposals[i].executed) {
                activeProposals[activeCount] = i;
                activeCount++;
            }
        }
        
        // Resize array to actual count
        uint256[] memory result = new uint256[](activeCount);
        for (uint256 i = 0; i < activeCount; i++) {
            result[i] = activeProposals[i];
        }
        
        return result;
    }
    
    function getWinningOption(uint256 _proposalId) 
        external 
        view 
        proposalExists(_proposalId) 
        returns (uint256 winningOption, uint256 winningVotes) 
    {
        Proposal storage proposal = proposals[_proposalId];
        require(block.timestamp >= proposal.deadline, "Voting still active");
        
        winningOption = 0;
        winningVotes = proposal.voteCounts[0];
        
        for (uint256 i = 1; i < proposal.options.length; i++) {
            if (proposal.voteCounts[i] > winningVotes) {
                winningVotes = proposal.voteCounts[i];
                winningOption = i;
            }
        }
    }
}
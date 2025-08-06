// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./GovernanceToken.sol";

contract USAPresidentialElection is ReentrancyGuard, Ownable {
    GovernanceToken public governanceToken;
    
    struct Candidate {
        string name;
        string party;
        string state;
        string description;
        uint256 voteCount;
        bool active;
    }
    
    struct Voter {
        bool hasVoted;
        uint256 candidateId;
        string state;
        uint256 votingPower;
    }
    
    mapping(uint256 => Candidate) public candidates;
    mapping(address => Voter) public voters;
    
    uint256 public candidateCount;
    uint256 public totalVotes;
    uint256 public electionDeadline;
    bool public electionActive;
    string public electionTitle;
    
    event VoteCast(
        address indexed voter,
        uint256 indexed candidateId,
        string candidateName,
        uint256 votingPower,
        string voterState
    );
    
    event ElectionStarted(string title, uint256 deadline);
    event ElectionEnded(uint256 winningCandidateId, string winnerName, uint256 totalVotes);
    event CandidateAdded(uint256 candidateId, string name, string party);
    
    constructor(address _governanceToken) Ownable(msg.sender) {
        governanceToken = GovernanceToken(_governanceToken);
        electionTitle = "USA Presidential Election 2024";
        electionActive = false;
    }
    
    modifier onlyDuringElection() {
        require(electionActive, "Election is not active");
        require(block.timestamp < electionDeadline, "Election has ended");
        _;
    }
    
    modifier hasVotingRights() {
        require(governanceToken.balanceOf(msg.sender) > 0, "Must hold voting tokens to participate");
        _;
    }
    
    // Owner adds candidates
    function addCandidate(
        string memory _name,
        string memory _party,
        string memory _state,
        string memory _description
    ) external onlyOwner {
        require(bytes(_name).length > 0, "Candidate name required");
        require(bytes(_party).length > 0, "Party required");
        
        candidates[candidateCount] = Candidate({
            name: _name,
            party: _party,
            state: _state,
            description: _description,
            voteCount: 0,
            active: true
        });
        
        emit CandidateAdded(candidateCount, _name, _party);
        candidateCount++;
    }
    
    // Start the election
    function startElection(uint256 _durationDays) external onlyOwner {
        require(!electionActive, "Election already active");
        require(_durationDays >= 1 && _durationDays <= 30, "Duration must be 1-30 days");
        
        electionDeadline = block.timestamp + (_durationDays * 1 days);
        electionActive = true;
        
        emit ElectionStarted(electionTitle, electionDeadline);
    }
    
    // Vote for president
    function vote(uint256 _candidateId, string memory _voterState) 
        external 
        hasVotingRights 
        onlyDuringElection 
        nonReentrant 
    {
        require(_candidateId < candidateCount, "Invalid candidate");
        require(candidates[_candidateId].active, "Candidate not active");
        require(!voters[msg.sender].hasVoted, "Already voted");
        require(bytes(_voterState).length > 0, "Voter state required");
        
        uint256 votingPower = governanceToken.balanceOf(msg.sender);
        
        // Record the vote
        voters[msg.sender] = Voter({
            hasVoted: true,
            candidateId: _candidateId,
            state: _voterState,
            votingPower: votingPower
        });
        
        // Update candidate vote count
        candidates[_candidateId].voteCount += votingPower;
        totalVotes += votingPower;
        
        emit VoteCast(
            msg.sender,
            _candidateId,
            candidates[_candidateId].name,
            votingPower,
            _voterState
        );
    }
    
    // End election (only after deadline)
    function endElection() external onlyOwner {
        require(electionActive, "Election not active");
        require(block.timestamp >= electionDeadline, "Election still ongoing");
        
        electionActive = false;
        
        // Find winner
        uint256 winningCandidateId = 0;
        uint256 highestVotes = candidates[0].voteCount;
        
        for (uint256 i = 1; i < candidateCount; i++) {
            if (candidates[i].voteCount > highestVotes) {
                highestVotes = candidates[i].voteCount;
                winningCandidateId = i;
            }
        }
        
        emit ElectionEnded(winningCandidateId, candidates[winningCandidateId].name, totalVotes);
    }
    
    // Get candidate details
    function getCandidate(uint256 _candidateId) 
        external 
        view 
        returns (
            string memory name,
            string memory party,
            string memory state,
            string memory description,
            uint256 voteCount,
            bool active
        ) 
    {
        require(_candidateId < candidateCount, "Invalid candidate");
        Candidate memory candidate = candidates[_candidateId];
        return (
            candidate.name,
            candidate.party,
            candidate.state,
            candidate.description,
            candidate.voteCount,
            candidate.active
        );
    }
    
    // Get all candidates
    function getAllCandidates() external view returns (
        string[] memory names,
        string[] memory parties,
        string[] memory states,
        uint256[] memory voteCounts,
        bool[] memory activeStatus
    ) {
        names = new string[](candidateCount);
        parties = new string[](candidateCount);
        states = new string[](candidateCount);
        voteCounts = new uint256[](candidateCount);
        activeStatus = new bool[](candidateCount);
        
        for (uint256 i = 0; i < candidateCount; i++) {
            names[i] = candidates[i].name;
            parties[i] = candidates[i].party;
            states[i] = candidates[i].state;
            voteCounts[i] = candidates[i].voteCount;
            activeStatus[i] = candidates[i].active;
        }
        
        return (names, parties, states, voteCounts, activeStatus);
    }
    
    // Get election info
    function getElectionInfo() external view returns (
        string memory title,
        uint256 deadline,
        bool active,
        uint256 totalVotesCast,
        uint256 totalCandidates
    ) {
        return (
            electionTitle,
            electionDeadline,
            electionActive,
            totalVotes,
            candidateCount
        );
    }
    
    // Get voter info
    function getVoterInfo(address _voter) external view returns (
        bool hasVoted,
        uint256 candidateId,
        string memory candidateName,
        string memory voterState,
        uint256 votingPower
    ) {
        Voter memory voter = voters[_voter];
        string memory candName = "";
        
        if (voter.hasVoted) {
            candName = candidates[voter.candidateId].name;
        }
        
        return (
            voter.hasVoted,
            voter.candidateId,
            candName,
            voter.state,
            voter.votingPower
        );
    }
    
    // Get winner (only after election ends)
    function getWinner() external view returns (
        uint256 candidateId,
        string memory name,
        string memory party,
        uint256 voteCount,
        uint256 votePercentage
    ) {
        require(!electionActive, "Election still active");
        require(totalVotes > 0, "No votes cast");
        
        uint256 winningCandidateId = 0;
        uint256 highestVotes = candidates[0].voteCount;
        
        for (uint256 i = 1; i < candidateCount; i++) {
            if (candidates[i].voteCount > highestVotes) {
                highestVotes = candidates[i].voteCount;
                winningCandidateId = i;
            }
        }
        
        uint256 percentage = (highestVotes * 100) / totalVotes;
        
        return (
            winningCandidateId,
            candidates[winningCandidateId].name,
            candidates[winningCandidateId].party,
            highestVotes,
            percentage
        );
    }
    
    // Emergency functions
    function deactivateCandidate(uint256 _candidateId) external onlyOwner {
        require(_candidateId < candidateCount, "Invalid candidate");
        candidates[_candidateId].active = false;
    }
    
    function setElectionTitle(string memory _title) external onlyOwner {
        electionTitle = _title;
    }
}
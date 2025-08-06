// Contract ABIs - These would normally be imported from compiled contracts
export const GOVERNANCE_TOKEN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function mint(address to, uint256 amount)",
  "function burn(uint256 amount)",
  "function getVotingPower(address account) view returns (uint256)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)"
];

export const USA_ELECTION_ABI = [
  "function governanceToken() view returns (address)",
  "function candidateCount() view returns (uint256)",
  "function totalVotes() view returns (uint256)",
  "function electionDeadline() view returns (uint256)",
  "function electionActive() view returns (bool)",
  "function electionTitle() view returns (string)",
  "function vote(uint256 candidateId, string memory voterState)",
  "function getCandidate(uint256 candidateId) view returns (string memory name, string memory party, string memory state, string memory description, uint256 voteCount, bool active)",
  "function getAllCandidates() view returns (string[] memory names, string[] memory parties, string[] memory states, uint256[] memory voteCounts, bool[] memory activeStatus)",
  "function getElectionInfo() view returns (string memory title, uint256 deadline, bool active, uint256 totalVotesCast, uint256 totalCandidates)",
  "function getVoterInfo(address voter) view returns (bool hasVoted, uint256 candidateId, string memory candidateName, string memory voterState, uint256 votingPower)",
  "function getWinner() view returns (uint256 candidateId, string memory name, string memory party, uint256 voteCount, uint256 votePercentage)",
  "event VoteCast(address indexed voter, uint256 indexed candidateId, string candidateName, uint256 votingPower, string voterState)",
  "event ElectionStarted(string title, uint256 deadline)",
  "event ElectionEnded(uint256 winningCandidateId, string winnerName, uint256 totalVotes)",
  "event CandidateAdded(uint256 candidateId, string name, string party)"
];

export const SIMPLE_VOTING_ABI = [
  "function governanceToken() view returns (address)",
  "function proposalCount() view returns (uint256)",
  "function vote(uint256 proposalId, uint256 optionIndex)",
  "function getProposal(uint256 proposalId) view returns (string memory title, string memory description, string[] memory options, uint256 deadline, uint256 totalVotes, bool active)",
  "function getVoteCounts(uint256 proposalId) view returns (uint256[] memory)",
  "function hasUserVoted(uint256 proposalId, address user) view returns (bool)",
  "function getUserVote(uint256 proposalId, address user) view returns (uint256)",
  "function getWinningOption(uint256 proposalId) view returns (uint256 winningOption, uint256 winningVotes)",
  "function getActiveProposals() view returns (uint256[] memory)",
  "function createProposal(string memory title, string memory description, string[] memory options, uint256 durationDays)",
  "function deactivateProposal(uint256 proposalId)",
  "event VoteCast(uint256 indexed proposalId, address indexed voter, uint256 optionIndex, uint256 votingPower)",
  "event ProposalActivated(uint256 indexed proposalId, string title)",
  "event ProposalDeactivated(uint256 indexed proposalId)"
];

export const DAO_VOTING_ABI = [
  "function governanceToken() view returns (address)",
  "function proposalCount() view returns (uint256)",
  "function minimumTokensToPropose() view returns (uint256)",
  "function proposalDuration() view returns (uint256)",
  "function quorumPercentage() view returns (uint256)",
  "function createProposal(string memory title, string memory description, string[] memory options)",
  "function vote(uint256 proposalId, uint256 optionIndex)",
  "function executeProposal(uint256 proposalId)",
  "function getProposal(uint256 proposalId) view returns (uint256 id, string memory title, string memory description, string[] memory options, uint256 deadline, uint256 totalVotes, bool executed, address proposer, uint256 createdAt)",
  "function getProposalDetails(uint256 proposalId) view returns (uint256 id, string memory title, string memory description, string[] memory options, uint256 deadline, uint256 totalVotes, uint256 totalVoters, uint256 quorumRequired, bool quorumReached, bool executed, address proposer, uint256 createdAt)",
  "function getProposalVoteCounts(uint256 proposalId) view returns (uint256[] memory)",
  "function hasUserVoted(uint256 proposalId, address user) view returns (bool)",
  "function getUserVote(uint256 proposalId, address user) view returns (uint256)",
  "function getVoterPower(uint256 proposalId, address voter) view returns (uint256)",
  "function getWinningOption(uint256 proposalId) view returns (uint256 winningOption, uint256 winningVotes)",
  "function getUserProposals(address user) view returns (uint256[] memory)",
  "function getUserVotes(address user) view returns (uint256[] memory)",
  "function canPropose(address user) view returns (bool)",
  "function getActiveProposals() view returns (uint256[] memory)",
  "function setMinimumTokensToPropose(uint256 amount)",
  "function setProposalDuration(uint256 duration)",
  "function setQuorumPercentage(uint256 percentage)",
  "event ProposalCreated(uint256 indexed proposalId, address indexed proposer, string title, string description, string[] options, uint256 deadline, uint256 quorumRequired)",
  "event VoteCast(uint256 indexed proposalId, address indexed voter, uint256 optionIndex, uint256 votingPower)",
  "event ProposalExecuted(uint256 indexed proposalId, uint256 winningOption, bool quorumReached)",
  "event QuorumReached(uint256 indexed proposalId, uint256 totalVotes, uint256 quorumRequired)"
];
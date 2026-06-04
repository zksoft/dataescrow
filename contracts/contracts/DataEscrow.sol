// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract DataEscrow {
    struct Escrow { address depositor; address beneficiary; uint256 amount; string desc; bool released; bool refunded; uint256 createdAt; }
    Escrow[] public escrows;
    mapping(address => uint256[]) private mySent;
    mapping(address => uint256[]) private myReceived;
    event Created(uint256 indexed id, address depositor, address beneficiary, uint256 amount);
    event Released(uint256 indexed id);
    event Refunded(uint256 indexed id);
    function create(address beneficiary, string calldata desc) external payable returns (uint256 id) {
        require(msg.value > 0, "Need ETH");
        id = escrows.length;
        escrows.push(Escrow(msg.sender, beneficiary, msg.value, desc, false, false, block.timestamp));
        mySent[msg.sender].push(id);
        myReceived[beneficiary].push(id);
        emit Created(id, msg.sender, beneficiary, msg.value);
    }
    function release(uint256 id) external {
        Escrow storage e = escrows[id];
        require(msg.sender == e.depositor && !e.released && !e.refunded, "Cannot release");
        e.released = true;
        payable(e.beneficiary).transfer(e.amount);
        emit Released(id);
    }
    function refund(uint256 id) external {
        Escrow storage e = escrows[id];
        require(msg.sender == e.beneficiary && !e.released && !e.refunded, "Cannot refund");
        e.refunded = true;
        payable(e.depositor).transfer(e.amount);
        emit Refunded(id);
    }
    function getEscrow(uint256 id) external view returns (address depositor, address beneficiary, uint256 amount, string memory desc, bool released, bool refunded, uint256 createdAt) {
        Escrow storage e = escrows[id];
        return (e.depositor, e.beneficiary, e.amount, e.desc, e.released, e.refunded, e.createdAt);
    }
    function getMySent() external view returns (uint256[] memory) { return mySent[msg.sender]; }
    function getMyReceived() external view returns (uint256[] memory) { return myReceived[msg.sender]; }
    function totalEscrows() external view returns (uint256) { return escrows.length; }
}

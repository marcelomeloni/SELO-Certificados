// SPDX-License-Identifier: MIT
pragma solidity ^0.9.0;

/// @notice On-chain registry of certificate IDs and the SHA-256 hashes of their PDFs.
contract SeloRegistry {
    error Unauthorized();
    error InvalidOwner();
    error InvalidCertificateId();
    error EmptyPdfHash();
    error CertificateAlreadyRegistered();
    error PdfHashAlreadyRegistered();
    error OwnershipUnchanged();

    event CertificateRegistered(
        bytes32 indexed idHash,
        string id,
        bytes32 indexed pdfHash,
        uint256 issuedAt
    );
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    uint256 private constant ID_LENGTH = 9;
    uint256 private constant DASH_INDEX = 4;
    bytes1 private constant DASH = "-";
    bytes1 private constant DIGIT_ZERO = "0";
    bytes1 private constant DIGIT_NINE = "9";
    bytes1 private constant LETTER_A = "A";
    bytes1 private constant LETTER_F = "F";

    address private _owner;
    mapping(bytes32 idHash => bytes32 pdfHash) private _pdfHashByIdHash;
    mapping(bytes32 pdfHash => string id) private _idByPdfHash;
    mapping(bytes32 idHash => uint256 issuedAt) private _issuedAtByIdHash;

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert InvalidOwner();
        _owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    modifier onlyOwner() {
        if (msg.sender != _owner) revert Unauthorized();
        _;
    }

    function owner() external view returns (address) {
        return _owner;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert InvalidOwner();
        if (newOwner == _owner) revert OwnershipUnchanged();
        emit OwnershipTransferred(_owner, newOwner);
        _owner = newOwner;
    }

    /// @notice Registers the PDF hash under a canonical ID, enabling lookup by ID or by hash.
    function register(string calldata id, bytes32 pdfHash) external onlyOwner {
        if (!_isValidId(id)) revert InvalidCertificateId();
        if (pdfHash == bytes32(0)) revert EmptyPdfHash();

        bytes32 idHash = keccak256(bytes(id));
        if (_pdfHashByIdHash[idHash] != bytes32(0)) revert CertificateAlreadyRegistered();
        if (bytes(_idByPdfHash[pdfHash]).length != 0) revert PdfHashAlreadyRegistered();

        uint256 issuedAt = block.timestamp;
        _pdfHashByIdHash[idHash] = pdfHash;
        _idByPdfHash[pdfHash] = id;
        _issuedAtByIdHash[idHash] = issuedAt;

        emit CertificateRegistered(idHash, id, pdfHash, issuedAt);
    }

    function pdfHashById(string calldata id) external view returns (bytes32) {
        return _pdfHashByIdHash[keccak256(bytes(id))];
    }

    function issuedAtById(string calldata id) external view returns (uint256) {
        return _issuedAtByIdHash[keccak256(bytes(id))];
    }

    function verifyById(string calldata id, bytes32 pdfHash) external view returns (bool) {
        if (pdfHash == bytes32(0)) return false;
        return _pdfHashByIdHash[keccak256(bytes(id))] == pdfHash;
    }

    /// @notice Looks up a certificate using only the SHA-256 hash of its PDF.
    function verifyByPdfHash(
        bytes32 pdfHash
    ) external view returns (bool registered, string memory id) {
        if (pdfHash == bytes32(0)) return (false, "");
        id = _idByPdfHash[pdfHash];
        registered = bytes(id).length != 0;
    }

    function _isValidId(string calldata id) private pure returns (bool) {
        bytes calldata raw = bytes(id);
        if (raw.length != ID_LENGTH || raw[DASH_INDEX] != DASH) return false;
        for (uint256 i = 0; i < raw.length; ++i) {
            if (i == DASH_INDEX) continue;
            if (!_isUpperHexDigit(raw[i])) return false;
        }
        return true;
    }

    function _isUpperHexDigit(bytes1 char) private pure returns (bool) {
        return (char >= DIGIT_ZERO && char <= DIGIT_NINE) ||
            (char >= LETTER_A && char <= LETTER_F);
    }
}

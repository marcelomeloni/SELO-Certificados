// SPDX-License-Identifier: MIT
pragma solidity ^0.9.0;

import {Test} from "forge-std/Test.sol";
import {SeloRegistry} from "../src/SeloRegistry.sol";

contract SeloRegistryTest is Test {
    SeloRegistry private registry;
    address private constant ISSUER = address(0x1111);
    address private constant STRANGER = address(0x2222);
    string private constant ID = "7F3A-92C1";
    bytes32 private constant PDF_HASH = keccak256("pdf do certificado 7F3A-92C1");
    bytes32 private constant OTHER_HASH = keccak256("outro pdf");

    function setUp() public {
        vm.warp(1_700_000_000);
        registry = new SeloRegistry(ISSUER);
    }

    function test_RegisterAndVerifyById() public {
        vm.expectEmit(true, true, false, true);
        emit SeloRegistry.CertificateRegistered(
            keccak256(bytes(ID)),
            ID,
            PDF_HASH,
            block.timestamp
        );
        vm.prank(ISSUER);
        registry.register(ID, PDF_HASH);

        assertTrue(registry.verifyById(ID, PDF_HASH));
        assertEq(registry.pdfHashById(ID), PDF_HASH);
        assertEq(registry.issuedAtById(ID), block.timestamp);
    }

    function test_VerifyByPdfHashWithoutKnowingTheId() public {
        vm.prank(ISSUER);
        registry.register(ID, PDF_HASH);

        (bool registered, string memory foundId) = registry.verifyByPdfHash(PDF_HASH);
        assertTrue(registered);
        assertEq(foundId, ID);
    }

    function test_VerifyByIdWithWrongHashReturnsFalse() public {
        vm.prank(ISSUER);
        registry.register(ID, PDF_HASH);

        assertFalse(registry.verifyById(ID, OTHER_HASH));
        assertFalse(registry.verifyById(ID, bytes32(0)));
    }

    function test_UnknownIdAndUnknownHashReturnEmpty() public view {
        assertEq(registry.pdfHashById(ID), bytes32(0));
        assertFalse(registry.verifyById(ID, PDF_HASH));
        assertEq(registry.issuedAtById(ID), 0);

        (bool registered, string memory foundId) = registry.verifyByPdfHash(PDF_HASH);
        assertFalse(registered);
        assertEq(foundId, "");

        (bool zeroRegistered, string memory zeroId) = registry.verifyByPdfHash(bytes32(0));
        assertFalse(zeroRegistered);
        assertEq(zeroId, "");
    }

    function test_RevertWhen_RegisterIsCalledByNonOwner() public {
        vm.prank(STRANGER);
        vm.expectRevert(SeloRegistry.Unauthorized.selector);
        registry.register(ID, PDF_HASH);
    }

    function test_RevertWhen_IdIsAlreadyRegistered() public {
        vm.startPrank(ISSUER);
        registry.register(ID, PDF_HASH);
        vm.expectRevert(SeloRegistry.CertificateAlreadyRegistered.selector);
        registry.register(ID, OTHER_HASH);
        vm.stopPrank();
    }

    function test_RevertWhen_PdfHashIsAlreadyRegistered() public {
        vm.startPrank(ISSUER);
        registry.register(ID, PDF_HASH);
        vm.expectRevert(SeloRegistry.PdfHashAlreadyRegistered.selector);
        registry.register("AB12-CD34", PDF_HASH);
        vm.stopPrank();
    }

    function test_RevertWhen_IdIsInvalid() public {
        vm.startPrank(ISSUER);
        _expectInvalidId("");
        _expectInvalidId("7F3A92C1");
        _expectInvalidId("7f3a-92c1");
        _expectInvalidId("7F3A-92C");
        _expectInvalidId("7F3A-92G1");
        _expectInvalidId("7F3A_92C1");
        vm.stopPrank();
    }

    function test_RevertWhen_PdfHashIsZero() public {
        vm.prank(ISSUER);
        vm.expectRevert(SeloRegistry.EmptyPdfHash.selector);
        registry.register(ID, bytes32(0));
    }

    function test_RevertWhen_ConstructorOwnerIsZero() public {
        vm.expectRevert(SeloRegistry.InvalidOwner.selector);
        new SeloRegistry(address(0));
    }

    function test_TransferOwnership() public {
        assertEq(registry.owner(), ISSUER);

        vm.expectEmit(true, true, false, false);
        emit SeloRegistry.OwnershipTransferred(ISSUER, STRANGER);
        vm.prank(ISSUER);
        registry.transferOwnership(STRANGER);
        assertEq(registry.owner(), STRANGER);

        vm.prank(ISSUER);
        vm.expectRevert(SeloRegistry.Unauthorized.selector);
        registry.register(ID, PDF_HASH);

        vm.prank(STRANGER);
        registry.register(ID, PDF_HASH);
        assertTrue(registry.verifyById(ID, PDF_HASH));
    }

    function test_RevertWhen_TransferOwnershipIsInvalid() public {
        vm.startPrank(ISSUER);
        vm.expectRevert(SeloRegistry.InvalidOwner.selector);
        registry.transferOwnership(address(0));
        vm.expectRevert(SeloRegistry.OwnershipUnchanged.selector);
        registry.transferOwnership(ISSUER);
        vm.stopPrank();

        vm.prank(STRANGER);
        vm.expectRevert(SeloRegistry.Unauthorized.selector);
        registry.transferOwnership(STRANGER);
    }

    function _expectInvalidId(string memory candidate) private {
        vm.expectRevert(SeloRegistry.InvalidCertificateId.selector);
        registry.register(candidate, PDF_HASH);
    }
}

import { createPublicClient, createWalletClient, http, } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import registryAbi from "../abi/SeloRegistry.json" with { type: "json" };
const REGISTRY_ABI = registryAbi;
const ZERO_HASH = `0x${"0".repeat(64)}`;
export function createOnChainRegistry(config) {
    const { rpcUrl, registryAddress, issuerPrivateKey } = config;
    if (!rpcUrl || !registryAddress || !issuerPrivateKey) {
        return disabledRegistry();
    }
    const abi = REGISTRY_ABI;
    const transport = http(rpcUrl);
    const publicClient = createPublicClient({ transport });
    const account = privateKeyToAccount(issuerPrivateKey);
    const walletClient = createWalletClient({ account, transport });
    return {
        enabled: true,
        async register(id, pdfHash) {
            const hash = await walletClient.writeContract({
                address: registryAddress,
                abi,
                functionName: "register",
                args: [id, pdfHash],
                account,
                chain: undefined,
            });
            await publicClient.waitForTransactionReceipt({ hash });
            return hash;
        },
        async findPdfHashById(id) {
            const hash = await publicClient.readContract({
                address: registryAddress,
                abi,
                functionName: "pdfHashById",
                args: [id],
            });
            return hash === ZERO_HASH ? null : hash;
        },
        async findIdByPdfHash(pdfHash) {
            const result = await publicClient.readContract({
                address: registryAddress,
                abi,
                functionName: "verifyByPdfHash",
                args: [pdfHash],
            });
            const [registered, id] = result;
            return registered ? id : null;
        },
        async verifyById(id, pdfHash) {
            return publicClient.readContract({
                address: registryAddress,
                abi,
                functionName: "verifyById",
                args: [id, pdfHash],
            });
        },
    };
}
function disabledRegistry() {
    return {
        enabled: false,
        async register() {
            return null;
        },
        async findPdfHashById() {
            return null;
        },
        async findIdByPdfHash() {
            return null;
        },
        async verifyById() {
            return false;
        },
    };
}

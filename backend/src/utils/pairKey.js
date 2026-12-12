// ---------------- GENERATE PAIR KEY ----------------

const generatePairKey = (firstUserId, secondUserId) => {
    return [
        firstUserId.toString(),
        secondUserId.toString()
    ]
        .sort()
        .join(":");
};

module.exports = generatePairKey;
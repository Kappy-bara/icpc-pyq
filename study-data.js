// Structured Study Material Dataset for ICPC India Regionals Archive
window.ICPC_STUDY_DATA = {
  topics: [
    {
      id: "basic-number-theory",
      title: "Basic Number Theory",
      subtitle: "Luv Competitive Programming Course · Complete 25-Lecture Reference",
      playlistId: "PLauivoElc3giVROwL-6g9hO-LlSen_NaV",
      playlistUrl: "https://www.youtube.com/playlist?list=PLauivoElc3giVROwL-6g9hO-LlSen_NaV",
      instructor: "Luv",
      lectureCount: 25,
      totalDuration: "~6h 58m",
      relatedArchiveTopics: ["Number Theory", "Modular Arithmetic", "Bitwise / XOR", "Bitmask DP", "Combinatorics", "Math"],
      overview: "A complete, step-by-step mastery path covering modular arithmetic, bitwise manipulation & bitmasking, Euclidean GCD, binary exponentiation, Euler's totient theorem, divisors, prime factorization, Sieve of Eratosthenes & LPF/HPF variations, modular multiplicative inverses, and inclusion-exclusion.",
      modules: [
        { id: "ALL", label: "All Modules (25)" },
        { id: "modular-intro", label: "1. Modular Arithmetic & Roadmap" },
        { id: "bits-masks", label: "2. Bits, XOR & Bitmasking" },
        { id: "gcd-exp", label: "3. Euclid GCD & Exponentiation" },
        { id: "divisors-primes", label: "4. Divisors & Prime Factorization" },
        { id: "sieve", label: "5. Sieve & Variations" },
        { id: "mmi-pie", label: "6. Modular Inverse & Inclusion-Exclusion" }
      ],
      lectures: [
        {
          order: 1,
          ep: "EP 11",
          module: "modular-intro",
          videoId: "RCq5TYMZEwg",
          duration: "14:58",
          title: "Why Print Answer Modulo 10^9+7 | Modular Arithmetic",
          summary: "Explains why competitive programming outputs overflow standard 64-bit integers exponentially (e.g., 25! ≈ 1.55×10²⁵ > 2⁶³−1), derives stepwise modular arithmetic identities, and justifies why M = 10⁹ + 7 is the standard prime modulus.",
          keyPoints: [
            "Applying modulo only at the end fails once an intermediate product overflows 64-bit long long (~9.22 × 10¹⁸); reduce inside every loop iteration.",
            "Why M = 10⁹ + 7: (1) It is prime, guaranteeing modular multiplicative inverses exist for all 1 ≤ a < M; (2) M² ≈ 10¹⁸ fits in signed 64-bit long long before taking % M; (3) Just fits in 32-bit signed int (< 2.14 × 10⁹).",
            "For negative values during subtraction, C++ % yields negative remainders: always normalize using ((a - b) % M + M) % M.",
            "Division does NOT distribute directly over %: (a / b) % M requires Modular Multiplicative Inverse (covered in EP 61)."
          ],
          formulas: [
            "(a + b) mod M = ((a mod M) + (b mod M)) mod M",
            "(a × b) mod M = ((a mod M) × (b mod M)) mod M",
            "(a − b) mod M = ((a mod M) − (b mod M) + M) mod M",
            "N! mod M = (∏_{i=1..N} (i mod M)) mod M"
          ],
          complexity: "Time: O(N) for N! · Space: O(1)",
          pitfalls: "Never use int for multiplying two values < 10⁹+7; promote to long long (1LL * a * b % M) first.",
          code: `const long long M = 1e9 + 7;
long long fact = 1;
for (int i = 2; i <= n; ++i) {
    fact = (fact * i) % M;
}
// Safe modular subtraction:
long long diff = ((a - b) % M + M) % M;`,
          practice: [
            { label: "Modular Factorial Basics (10^9+7)", url: "https://www.youtube.com/watch?v=RCq5TYMZEwg&list=PLauivoElc3giVROwL-6g9hO-LlSen_NaV" }
          ]
        },
        {
          order: 2,
          ep: "Intro",
          module: "modular-intro",
          videoId: "LbRfPQwBEXQ",
          duration: "6:54",
          title: "Ultimate Maths & Number Theory Course Roadmap",
          summary: "Outlines the full structure of the Number Theory track, prerequisites (loops, recursion, C++ basics), and how number theory connects bit manipulation, primes, modular inverses, and combinatorics in contests.",
          keyPoints: [
            "Roadmap starts from binary representation & bitwise tricks (EP 47–52), moves to Euclid's GCD & Binary Exponentiation + ETF (EP 53–56), then Divisors, Primes & Sieves (EP 57–60), and culminates in MMI & Inclusion-Exclusion (EP 61–66).",
            "Key prerequisite mindset: analyze constraints (N ≤ 10⁵ vs 10⁷ vs 10¹⁸) to decide between O(√N), Sieve precomputation, and O(log N) binary/modular algorithms."
          ],
          formulas: [
            "1 sec in C++ ≈ 10⁷–10⁸ elementary operations",
            "O(√N) ≤ 10⁷ when N ≤ 10¹⁴ | Sieve N log log N viable up to N ≈ 10⁷ | O(log N) handles N ≤ 10¹⁸"
          ],
          complexity: "Roadmap Overview",
          pitfalls: "Jumping into Sieve for single-number primality queries when O(√N) is simpler and handles N up to 10¹².",
          code: `// Pick your tool by constraint size:
// N <= 10^14, single query   -> O(sqrt(N)) trial division
// N <= 10^7, Q <= 10^6       -> Sieve + LPF/HPF in O(N log log N + Q log N)
// Exp <= 10^18               -> Binary Exponentiation O(log Exp)`,
          practice: []
        },
        {
          order: 3,
          ep: "EP 47",
          module: "bits-masks",
          videoId: "DYwhXwGj1L4",
          duration: "16:36",
          title: "Binary Numbers & Bits Basics",
          summary: "Covers binary positional representation, 0-based bit indexing from LSB to MSB, signed vs unsigned integer limits (31 value bits + 1 sign bit in signed int), and the classic (1 << 32) signed-shift overflow bug.",
          keyPoints: [
            "Bit positions are indexed 0-based from right (LSB = bit 0, value 2⁰ = 1) to left (MSB = bit 30 in positive signed 32-bit int).",
            "1 << n computes 2ⁿ in 32-bit signed int; therefore (1 << 31)−1 overflows signed int unless written as (1LL << 31) − 1 or 1U << 31.",
            "Signed N-bit integers hold [−2^(N−1), 2^(N−1) − 1] using two's complement (~x + 1 = −x), whereas unsigned holds [0, 2^N − 1].",
            "Even integers always have LSB = 0; odd integers always have LSB = 1."
          ],
          formulas: [
            "x = ∑_{i=0}^{k-1} b_i · 2^i  (b_i ∈ {0, 1})",
            "INT_MAX = (1LL << 31) − 1 = 2³¹ − 1 = 2,147,483,647",
            "UINT_MAX = (1ULL << 32) − 1 = 4,294,967,295",
            "−x ≡ ~x + 1 (two's complement representation)"
          ],
          complexity: "Bitwise shift / inspect: O(1)",
          pitfalls: "1 << i is undefined behavior in C++ for i ≥ 31 on 32-bit int! Always write 1LL << i when i can reach 31..62.",
          code: `void printBinary(int num) {
    for (int i = 10; i >= 0; --i) {
        cout << ((num >> i) & 1);
    }
    cout << "\\n";
}
// Careful: use 1LL << i for 64-bit masks!
long long maxSigned32 = (1LL << 31) - 1;`,
          practice: []
        },
        {
          order: 4,
          ep: "EP 48",
          module: "bits-masks",
          videoId: "yEa0vkjJSf0",
          duration: "21:26",
          title: "Playing with Bits: Check, Set, Unset & Count",
          summary: "Demonstrates exact bitmask recipes to test whether the i-th bit is set, turn a bit ON (set), turn a bit OFF (unset), toggle a bit, and count set bits both manually and via GCC builtins.",
          keyPoints: [
            "Check i-th bit: ((n & (1 << i)) != 0) or ((n >> i) & 1).",
            "Set i-th bit: n | (1 << i) forces bit i to 1 without altering other bits.",
            "Unset i-th bit: n & ~(1 << i) uses bitwise NOT of (1 << i) — a mask of all 1s except 0 at position i.",
            "Toggle i-th bit: n ^ (1 << i) flips 0 ↔ 1 at index i.",
            "Count set bits: loop i = 0..31, or use __builtin_popcount(x) for unsigned/int and __builtin_popcountll(x) for long long."
          ],
          formulas: [
            "isSet(n, i)   ⇔ (n & (1 << i)) ≠ 0",
            "set(n, i)     = n | (1 << i)",
            "unset(n, i)   = n & ~(1 << i)",
            "toggle(n, i)  = n ^ (1 << i)",
            "popcount(n)   = ∑_{i=0}^{B-1} ((n >> i) & 1)"
          ],
          complexity: "Single bit op: O(1) · Manual popcount: O(B) or O(popcount) via Kernighan",
          pitfalls: "Using __builtin_popcount(ll) on a 64-bit integer silently truncates high 32 bits! Always use __builtin_popcountll for long long.",
          code: `bool isSet(long long n, int i)   { return (n & (1LL << i)) != 0; }
long long setBit(long long n, int i)    { return n | (1LL << i); }
long long unsetBit(long long n, int i)  { return n & ~(1LL << i); }
long long toggleBit(long long n, int i) { return n ^ (1LL << i); }

int countBits(long long n) {
    int cnt = 0;
    while (n > 0) {
        n &= (n - 1); // clears lowest set bit
        cnt++;
    }
    return cnt; // or simply __builtin_popcountll(n)
}`,
          practice: []
        },
        {
          order: 5,
          ep: "EP 49",
          module: "bits-masks",
          videoId: "XjtYsFjXtoE",
          duration: "22:57",
          title: "6 Amazing Bit Manipulation Tricks",
          summary: "Covers 6 essential bitwise idioms used in competitive programming: fast parity checks, halving/doubling via shifts, ASCII uppercase/lowercase bit flipping via bit 5, clearing prefixes/suffixes of bits, and O(1) power-of-2 detection.",
          keyPoints: [
            "Trick 1 (Odd / Even): n & 1 is 1 for odd, 0 for even (faster & cleaner than % 2).",
            "Trick 2 (Multiply / Divide by 2): n << 1 equals 2n; n >> 1 equals ⌊n / 2⌋ for non-negative n.",
            "Trick 3 (ASCII Case Conversion): 'A' (65) and 'a' (97) differ ONLY at bit 5 (32 = ' '). Set bit 5 to lowercase: c | ' '; clear bit 5 to uppercase: c & '_'.",
            "Trick 4 (Clear LSBs through bit i): n & ~((1 << (i + 1)) - 1).",
            "Trick 5 (Clear MSBs strictly above bit i): n & ((1 << (i + 1)) - 1).",
            "Trick 6 (Check Power of 2): n > 0 && (n & (n - 1)) == 0."
          ],
          formulas: [
            "toLower(c) = c | (1 << 5) = c | ' '",
            "toUpper(c) = c & ~(1 << 5) = c & '_'",
            "clearLSB(n, i) = n & ~((1 << (i + 1)) − 1)",
            "clearMSB(n, i) = n & ((1 << (i + 1)) − 1)",
            "isPowerOf2(n) ⇔ (n > 0) ∧ ((n & (n − 1)) = 0)"
          ],
          complexity: "Time: O(1) · Space: O(1)",
          pitfalls: "Trick 6 evaluates (0 & -1) == 0 as true if you forget the n > 0 guard; also operator precedence puts == higher than & in C++, so always parenthesize (n & (n - 1)) == 0!",
          code: `char toLower(char c) { return c | ' '; }
char toUpper(char c) { return c & '_'; }
int clearLSBUpto(int n, int i) { return n & ~((1 << (i + 1)) - 1); }
int clearMSBPast(int n, int i) { return n & ((1 << (i + 1)) - 1); }
bool isPow2(long long n) { return n > 0 && (n & (n - 1)) == 0; }`,
          practice: []
        },
        {
          order: 6,
          ep: "EP 50",
          module: "bits-masks",
          videoId: "SFOlkUnjtA4",
          duration: "12:04",
          title: "Power of XOR Operator",
          summary: "Explains the algebraic group properties of XOR (identity, self-inverse, associativity, commutativity) and demonstrates swapping two integers without temporary variables and finding the unique odd-frequency element in O(N) time, O(1) space.",
          keyPoints: [
            "Fundamental identities: x ^ x = 0 (self-inverse) and x ^ 0 = x (identity).",
            "XOR is commutative and associative, so ordering of terms never changes the total XOR.",
            "In-place XOR swap: a = a ^ b; b = b ^ a; a = a ^ b (only safe when a and b refer to distinct memory locations!).",
            "Single Unique Number: XORing an array where every value appears an even number of times except one leaves that single unique value in O(N) time and O(1) auxiliary space."
          ],
          formulas: [
            "x ⊕ x = 0    and    x ⊕ 0 = x",
            "a ⊕ b ⊕ b = a",
            "Odd-frequency element = a_1 ⊕ a_2 ⊕ ... ⊕ a_N"
          ],
          complexity: "Time: O(N) · Space: O(1)",
          pitfalls: "Running XOR-swap when a and b are aliases of the same array element (swap(arr[i], arr[i])) zeroes out the element!",
          code: `// Swap without temp (when &a != &b)
a ^= b; b ^= a; a ^= b;

// Find the only element appearing an odd number of times
int uniqueVal = 0;
for (int x : arr) uniqueVal ^= x;`,
          practice: []
        },
        {
          order: 7,
          ep: "EP 51",
          module: "bits-masks",
          videoId: "mqCdA8mcJeo",
          duration: "23:17",
          title: "What is Bitmasking with Example Question (Workers Intersection)",
          summary: "Introduces bitmasks as compact O(1)-set representations inside an integer (for universe sizes ≤ 60) and solves the Common Working Days among N Workers problem by replacing an O(30) inner loop with a single bitwise AND + popcount.",
          keyPoints: [
            "A bitmask maps a small set S ⊆ {0, 1, ..., B−1} onto one integer: bit i = 1 iff i ∈ S.",
            "Set intersection A ∩ B becomes (maskA & maskB), and |A ∩ B| becomes __builtin_popcount(maskA & maskB) in O(1).",
            "Workers Problem: N workers (N ≤ 5000), each available on days inside [0..30]. Store each worker's availability as a 32-bit int mask; compare all pairs (i, j) via __builtin_popcount(mask[i] & mask[j]) to maximize common days.",
            "Limitation: Standard unsigned long long holds at most 64 elements (beyond that, use std::bitset<K>)."
          ],
          formulas: [
            "Set Union: A ∪ B  →  maskA | maskB",
            "Set Intersection: A ∩ B  →  maskA & maskB",
            "|A ∩ B| = __builtin_popcount(maskA & maskB)"
          ],
          complexity: "Workers Pairwise Intersection: Time O(N²) · Space O(N)",
          pitfalls: "Trying to bitmask a set with element values > 60 in a long long overflows silently — use bitset or coordinates.",
          code: `vector<int> masks(n, 0);
for (int i = 0; i < n; ++i) {
    int numDays; cin >> numDays;
    while (numDays--) {
        int day; cin >> day; // 0..30
        masks[i] |= (1 << day);
    }
}
int best = 0;
for (int i = 0; i < n; ++i)
    for (int j = i + 1; j < n; ++j)
        best = max(best, __builtin_popcount(masks[i] & masks[j]));`,
          practice: [
            { label: "CF Blog: Bitwise & Bitmasking Problems", url: "https://codeforces.com/blog/entry/73558" }
          ]
        },
        {
          order: 8,
          ep: "EP 52",
          module: "bits-masks",
          videoId: "wpWGDHmpbgA",
          duration: "15:10",
          title: "How to Generate Subsets using Bit Masking",
          summary: "Shows how integers 0 through (2ⁿ − 1) establish a bijection with all 2ⁿ subsets of an n-element array, solving LeetCode 78 (Subsets) cleanly without recursion.",
          keyPoints: [
            "For an array of size n, there are 1 << n = 2ⁿ subsets, indexed by mask = 0, 1, ..., (1 << n) − 1.",
            "Inside the loop over mask, iterate i = 0..n−1; include nums[i] if (mask & (1 << i)) != 0.",
            "Since 2ⁿ explodes quickly, bitmask subset iteration is practical when n ≤ 20–22."
          ],
          formulas: [
            "Total Subsets = 2ⁿ = 1 << n",
            "mask ∈ [0, (1 << n) − 1]  ⇒  element i ∈ subset(mask) ⇔ (mask >> i) & 1 = 1"
          ],
          complexity: "Time: O(n · 2ⁿ) · Space: O(n · 2ⁿ) to store all subsets",
          pitfalls: "Computing (1 << n) when n = 31 overflows signed int; restrict iterative subset enumeration to n ≤ 22 anyway (beyond which O(n·2ⁿ) TLEs).",
          code: `vector<vector<int>> subsets(vector<int>& nums) {
    int n = nums.size();
    int total = 1 << n;
    vector<vector<int>> ans;
    ans.reserve(total);
    for (int mask = 0; mask < total; ++mask) {
        vector<int> cur;
        for (int i = 0; i < n; ++i) {
            if (mask & (1 << i)) cur.push_back(nums[i]);
        }
        ans.push_back(move(cur));
    }
    return ans;
}`,
          practice: [
            { label: "LeetCode 78: Subsets", url: "https://leetcode.com/problems/subsets/" }
          ]
        },
        {
          order: 9,
          ep: "EP 53",
          module: "gcd-exp",
          videoId: "utZcJ0leZ_g",
          duration: "18:45",
          title: "GCD & LCM using Euclid's Algorithm + Applications",
          summary: "Derives Euclid's recursive division step gcd(a, b) = gcd(b, a % b) from long-division remainders, proves O(log(min(a, b))) worst-case Fibonacci runtime, relates GCD to LCM, and demonstrates minimum fraction reduction.",
          keyPoints: [
            "Invariant: any common divisor of (a, b) also divides (a − q·b) = a % b, and vice versa.",
            "Order does NOT matter: if a < b initially, the first call swaps them automatically because gcd(a, b) → gcd(b, a % b) = gcd(b, a).",
            "In C++, __gcd(a, b) (<algorithm>) or std::gcd(a, b) (<numeric>, C++17) works out of the box in O(log(min(a, b))).",
            "Overflow-safe LCM: compute (a / gcd(a, b)) * b instead of (a * b) / gcd(a, b).",
            "Application: simplifying fraction p/q to lowest terms is simply (p / g) / (q / g) where g = gcd(p, q)."
          ],
          formulas: [
            "gcd(a, b) = gcd(b, a mod b),   gcd(a, 0) = a",
            "a × b = gcd(a, b) × lcm(a, b)",
            "lcm(a, b) = (a / gcd(a, b)) × b",
            "Extended identity (gcd of 3+ numbers): gcd(a, b, c) = gcd(gcd(a, b), c)"
          ],
          complexity: "Time: O(log(min(a, b))) · Space: O(1) iterative / O(log min) stack",
          pitfalls: "Computing (a * b) before dividing by gcd(a, b) overflows 64-bit long long when a, b > 3×10⁹; always divide first! Also std::gcd handles negatives cleanly whereas hand-written % can preserve negative signs.",
          code: `long long myGcd(long long a, long long b) {
    if (b == 0) return a;
    return myGcd(b, a % b);
}
long long myLcm(long long a, long long b) {
    if (a == 0 || b == 0) return 0;
    return (a / myGcd(a, b)) * b;
}`,
          practice: [
            { label: "Minimum Fraction & GCD Basics", url: "https://www.youtube.com/watch?v=utZcJ0leZ_g&list=PLauivoElc3giVROwL-6g9hO-LlSen_NaV" }
          ]
        },
        {
          order: 10,
          ep: "EP 54.1",
          module: "gcd-exp",
          videoId: "J63JPxqmyzg",
          duration: "13:25",
          title: "Binary Exponentiation: Recursive Method",
          summary: "Explains why floating-point pow(a, b) loses integer precision above 2⁵³ and derives divide-and-conquer recursive binary exponentiation in O(log b) time with modular reduction.",
          keyPoints: [
            "C++ standard pow(a, b) returns double (~53 bits of significand precision), breaking exact modular/integer answers for large powers.",
            "Split b in half: compute half = binExp(a, b / 2) ONCE (never twice, otherwise complexity stays O(b)!), then square it: half * half.",
            "If b is odd, multiply once more by a: (a * ((half * half) % M)) % M.",
            "Base case: b == 0 returns 1 (taking % M handles M = 1 edge case cleanly if returning 1 % M)."
          ],
          formulas: [
            "a⁰ = 1",
            "aᵇ = (a^(b/2))²           if b is even",
            "aᵇ = a · (a^((b−1)/2))²   if b is odd"
          ],
          complexity: "Time: O(log b) · Space: O(log b) recursion stack",
          pitfalls: "Calling binExp(a, b/2) * binExp(a, b/2) twice turns O(log b) into O(b)! Always store the recursive call in a local variable.",
          code: `long long binExpRec(long long a, long long b, long long M) {
    if (b == 0) return 1 % M;
    long long half = binExpRec(a, b / 2, M);
    long long sq = (half * half) % M;
    if (b & 1) return ((a % M) * sq) % M;
    return sq;
}`,
          practice: []
        },
        {
          order: 11,
          ep: "EP 54.2",
          module: "gcd-exp",
          videoId: "K8mJ27S72v0",
          duration: "11:36",
          title: "Binary Exponentiation: Iterative Method",
          summary: "Converts binary exponentiation into an O(1)-space iterative loop by walking through the binary digits of exponent b from LSB to MSB.",
          keyPoints: [
            "Write b in binary: b = ∑ c_k 2^k. Then aᵇ = ∏_{c_k = 1} a^(2^k).",
            "Maintain running base a (successively squared: a¹, a², a⁴, a⁸, ...) and running answer ans = 1.",
            "Whenever the current lowest bit of b is 1 (b & 1), multiply ans = (ans * a) % M.",
            "Each step shifts b >>= 1 and squares a = (a * a) % M, stopping when b == 0."
          ],
          formulas: [
            "b = ∑_{k=0}^{⌊log₂ b⌋} bit_k(b) · 2^k  ⇒  aᵇ = ∏_{bit_k(b)=1} a^(2^k) mod M"
          ],
          complexity: "Time: O(log b) · Space: O(1)",
          pitfalls: "Forgetting a %= M before the loop can overflow a * a if a ≥ 10⁹ initially and M ≤ 10⁹+7.",
          code: `long long binExpIter(long long a, long long b, long long M) {
    long long ans = 1 % M;
    a %= M;
    while (b > 0) {
        if (b & 1) ans = (ans * a) % M;
        a = (a * a) % M;
        b >>= 1;
    }
    return ans;
}`,
          practice: []
        },
        {
          order: 12,
          ep: "EP 55",
          module: "gcd-exp",
          videoId: "vz0P_2V0y7M",
          duration: "15:49",
          title: "Large Exponentiation using Binary Multiplication",
          summary: "Solves modular multiplication overflow when base a ≤ 10¹⁸ or modulus M ≤ 10¹⁸ (so (a * b) % M exceeds 64-bit long long) via O(log b) binary modular addition (Russian Peasant Multiplication).",
          keyPoints: [
            "Standard (a * a) % M fails when M > ~3 × 10⁹ because intermediate product reaches M² > 9 × 10¹⁸.",
            "Binary Multiplication replaces a × b mod M with repeated doubling & addition (identical structure to iterative binExp, swapping * with + and 1 with 0).",
            "Since (x + x) % M ≤ 2M − 2, addition never overflows 64-bit long long as long as M ≤ 4 × 10¹⁸.",
            "Combined binExp + binMultiply yields O(log b · log M) total time (note: in 64-bit GCC, (__int128)a * b % M gives O(1) multiplication too!)."
          ],
          formulas: [
            "(a × b) mod M = ∑_{bit_k(b)=1} (a · 2^k mod M)  (computed in O(log b) additions)",
            "Safe constraint: a, b, M ≤ 4 × 10¹⁸ for binary addition; any 64-bit for __int128"
          ],
          complexity: "Time: O(log b · log M) (or O(log b) with __int128) · Space: O(1)",
          pitfalls: "Still overflows if M > 4.6 × 10¹⁸ during (a + a) unless you adjust; in 64-bit GCC, __int128 avoids the extra log factor cleanly.",
          code: `long long binMultiply(long long a, long long b, long long M) {
    long long ans = 0;
    a %= M;
    while (b > 0) {
        if (b & 1) ans = (ans + a) % M;
        a = (a + a) % M;
        b >>= 1;
    }
    return ans;
}

long long binExpLarge(long long a, long long b, long long M) {
    long long ans = 1 % M;
    a %= M;
    while (b > 0) {
        if (b & 1) ans = binMultiply(ans, a, M);
        a = binMultiply(a, a, M);
        b >>= 1;
    }
    return ans;
}`,
          practice: []
        },
        {
          order: 13,
          ep: "EP 56.1",
          module: "gcd-exp",
          videoId: "GApcdkIe9WM",
          duration: "15:56",
          title: "Large Exponentiation with ETF & Euler's Theorem",
          summary: "Handles hyper-large exponents (e.g., computing a^(b^c) mod M where b^c > 10¹⁸) using Euler's Totient Function φ(n) and Euler's Theorem.",
          keyPoints: [
            "Euler's Totient Function φ(n) counts integers k ∈ [1, n] such that gcd(k, n) = 1.",
            "Formula: φ(n) = n · ∏_{p | n} (1 − 1/p). Special case for prime p: φ(p) = p − 1; for prime power p^k: φ(p^k) = p^k − p^(k−1).",
            "Euler's Theorem: whenever gcd(a, n) = 1, a^φ(n) ≡ 1 (mod n).",
            "Therefore, for coprime (a, M): a^b mod M ≡ a^(b mod φ(M)) mod M. Computing a^(b^c) mod M reduces to binExp(a, binExp(b, c, φ(M)), M)!"
          ],
          formulas: [
            "φ(n) = n · ∏_{prime p | n} (1 − 1/p)",
            "Euler's Theorem: gcd(a, M) = 1  ⇒  a^{φ(M)} ≡ 1 (mod M)",
            "a^{b^c} mod M ≡ a^{(b^c mod φ(M))} mod M   [for gcd(a, M) = 1]",
            "If M is prime: φ(M) = M − 1 (Fermat's Little Theorem)"
          ],
          complexity: "Single φ(M): O(√M) · Full a^(b^c) mod M: O(√M + log c + log M)",
          pitfalls: "Applying b mod φ(M) blindly when gcd(a, M) ≠ 1! General Euler reduction (for non-coprime base a and large b ≥ log₂ M) uses φ(M) + (b mod φ(M)).",
          code: `// Compute (a^(b^c)) % M when gcd(a, M) == 1 (e.g. M = 1e9+7)
const long long M = 1e9 + 7;
long long phiM = M - 1; // M is prime!
long long expVal = binExpIter(b, c, phiM);
long long ans = binExpIter(a, expVal, M);`,
          practice: []
        },
        {
          order: 14,
          ep: "EP 56.2",
          module: "gcd-exp",
          videoId: "877jLgKg_yg",
          duration: "9:56",
          title: "LeetCode 372 (Super Pow): ETF & Euler's Theorem",
          summary: "Applies Euler's Totient Function to LeetCode 372 (Super Pow): compute a^b mod 1337 where b is an array of up to 2000 digits by noticing 1337 = 7 × 191 is composite with φ(1337) = 1140.",
          keyPoints: [
            "Factor modulus 1337 = 7 × 191 (both prime), so φ(1337) = 1337 × (1 − 1/7) × (1 − 1/191) = 6 × 190 = 1140.",
            "Build bmod = (bmod * 10 + digit) % 1140 across the digit array.",
            "Edge case when gcd(a, 1337) ≠ 1 (i.e. a is divisible by 7 or 191) AND b mod 1140 == 0: if b > 0, don't let exponent become 0 (or better yet, reduce via generalized bmod = phi + (b % phi) if b ≥ phi, OR process digit-by-digit recursively with a^(10k + d) = (a^k)^10 · a^d)."
          ],
          formulas: [
            "1337 = 7 × 191  ⇒  φ(1337) = φ(7) · φ(191) = 6 × 190 = 1140",
            "Digit-by-digit alternative (works for ALL a): SuperPow(a, [..., d]) = SuperPow(a, [...])^{10} · a^d mod 1337"
          ],
          complexity: "Time: O(|b| + log φ) · Space: O(1)",
          pitfalls: "If a = 7 and b = [1, 1, 4, 0] (b = 1140), naive (b % 1140) gives 7⁰ mod 1337 = 1 instead of 7¹¹⁴⁰ mod 1337 = 756! Use general exponent mod φ(M) + φ(M) when b ≥ φ(M).",
          code: `int superPow(int a, vector<int>& b) {
    const int M = 1337, PHI = 1140;
    int exp = 0;
    bool gePhi = false;
    for (int d : b) {
        exp = exp * 10 + d;
        if (exp >= PHI) { gePhi = true; exp %= PHI; }
    }
    if (gePhi) exp += PHI; // safe even when gcd(a, 1337) != 1!
    return binExpIter(a, exp, M);
}`,
          practice: [
            { label: "LeetCode 372: Super Pow", url: "https://leetcode.com/problems/super-pow/" }
          ]
        },
        {
          order: 15,
          ep: "EP 57",
          module: "divisors-primes",
          videoId: "uy_C8BkuN9w",
          duration: "19:08",
          title: "Basics of Factors & Divisors Related Problems",
          summary: "Derives O(√N) divisor enumeration using factor pairing (i and N/i) and establishes the exact prime-factorization formulas for divisor count τ(N) and divisor sum σ(N).",
          keyPoints: [
            "Every divisor d ≤ √N pairs uniquely with complementary divisor N / d ≥ √N; only add N / i when i ≠ N / i (to avoid double counting perfect squares).",
            "Write N = p₁^{e₁} · p₂^{e₂} · ... · p_k^{e_k}. Each divisor picks an exponent c_i ∈ [0, e_i] independently.",
            "Divisor count τ(N) = ∏ (e_i + 1). Notice how tiny τ(N) actually is: even for N ≤ 10⁹, max τ(N) = 1344; for N ≤ 10¹⁸, max τ(N) = 103,680.",
            "Sum of divisors σ(N) = ∏ (1 + p_i + p_i² + ... + p_i^{e_i}) = ∏ (p_i^{e_i + 1} − 1) / (p_i − 1)."
          ],
          formulas: [
            "d | N  ⇒  (N / d) | N   (check i * i <= N)",
            "N = ∏_{i=1}^k p_i^{e_i}",
            "τ(N) = ∏_{i=1}^k (e_i + 1)",
            "σ(N) = ∏_{i=1}^k (p_i^{e_i + 1} − 1) / (p_i − 1)"
          ],
          complexity: "Divisors of single N: Time O(√N) · Space O(1)",
          pitfalls: "Double-counting √N when N is a perfect square if you forget if (n / i != i), and using sqrt(n) floats instead of i * i <= n (use 1LL * i * i <= n for large n!).",
          code: `long long count = 0, sum = 0;
for (long long i = 1; i * i <= n; ++i) {
    if (n % i == 0) {
        count++;
        sum += i;
        if (n / i != i) {
            count++;
            sum += n / i;
        }
    }
}`,
          practice: []
        },
        {
          order: 16,
          ep: "EP 58",
          module: "divisors-primes",
          videoId: "j8Y1fDgFnsI",
          duration: "17:04",
          title: "Prime Check & Prime Factorisation",
          summary: "Implements O(√N) primality testing and O(√N) prime factorization, proving why dividing out each smallest factor i from 2 upward guarantees i is always prime.",
          keyPoints: [
            "Primality check: handle n < 2 explicitly (neither 0 nor 1 is prime!), then check any divisor 2 ≤ i ≤ √n.",
            "Prime factorization invariant: scanning i = 2..√n while (n % i == 0) { push i; n /= i; } ensures every composite divisor's prime factors were already divided out earlier, so any hit i is guaranteed prime!",
            "Why the trailing check if (n > 1): every composite n has at least one prime factor ≤ √n, except possibly ONE single prime factor > √n remaining at the end (e.g., n = 2 × 17 or prime n).",
            "Time optimization: inside the loop, √n shrinks as n gets divided down — making average runtime much faster than √N_orig."
          ],
          formulas: [
            "Smallest prime factor of composite N is ≤ √N",
            "After dividing all factors i ≤ √N, remaining n > 1 is strictly prime"
          ],
          complexity: "Time: O(√N) worst case (when N is prime) · Space: O(log N) factors",
          pitfalls: "Forgetting n == 1 is NOT prime, and forgetting the post-loop if (n > 1) factors.push_back(n) which drops the largest prime factor whenever it exceeds √N!",
          code: `bool isPrime(long long n) {
    if (n < 2) return false;
    for (long long i = 2; i * i <= n; ++i)
        if (n % i == 0) return false;
    return true;
}

vector<long long> primeFactors(long long n) {
    vector<long long> pf;
    for (long long i = 2; i * i <= n; ++i) {
        while (n % i == 0) {
            pf.push_back(i);
            n /= i;
        }
    }
    if (n > 1) pf.push_back(n); // vital for prime cofactor > sqrt(n)!
    return pf;
}`,
          practice: []
        },
        {
          order: 17,
          ep: "EP 59",
          module: "sieve",
          videoId: "T8PaMnb0GPo",
          duration: "15:47",
          title: "Sieve Algorithm: Finding Primes Optimally",
          summary: "Introduces the Sieve of Eratosthenes for precomputing primality across [1..N] (up to N = 10⁷), explains starting inner loops at i*i, and proves the O(N log log N) complexity via the prime reciprocal harmonic series.",
          keyPoints: [
            "Precompute bool isPrime[N+1] initialized to true (with isPrime[0] = isPrime[1] = false).",
            "For each surviving prime i from 2 to N (or i*i ≤ N), mark all multiples j = 2i, 3i, ... (optimized: start at j = i*i) as false.",
            "Complexity analysis: even without prime filtering, N/2 + N/3 + ... = O(N log N). Restricting to primes gives ∑_{p ≤ N} N/p = O(N log log N) — practically linear (~3×10⁷ ops for N = 10⁷)!",
            "Once precomputed, Q primality queries take O(1) each instead of O(Q √N)."
          ],
          formulas: [
            "∑_{k=1}^{N} (N / k) ≈ N ln N   (Harmonic series)",
            "∑_{p ≤ N, p prime} (N / p) ≈ N ln(ln N)   (Mertens' 2nd Theorem)"
          ],
          complexity: "Precompute: Time O(N log log N) · Space O(N) · Query: O(1)",
          pitfalls: "Computing j = i * i inside 32-bit int when i > 46340 overflows signed int! Cast 1LL * i * i or bound outer loop i * i <= N.",
          code: `const int N = 1e7 + 5;
vector<bool> isPrime(N, true);
void buildSieve() {
    isPrime[0] = isPrime[1] = false;
    for (int i = 2; 1LL * i * i < N; ++i) {
        if (isPrime[i]) {
            for (int j = i * i; j < N; j += i) {
                isPrime[j] = false;
            }
        }
    }
}`,
          practice: []
        },
        {
          order: 18,
          ep: "EP 60",
          module: "sieve",
          videoId: "4a_zLjG4kXU",
          duration: "15:45",
          title: "Sieve Variations: LPF, HPF, Prime Factorization & All Divisors",
          summary: "Extends the Sieve of Eratosthenes to store Lowest Prime Factor (LPF) and Highest Prime Factor (HPF), enabling O(log N) prime factorization per query and O(N log N) all-divisors generation.",
          keyPoints: [
            "Highest Prime Factor (HPF): do NOT start inner loop at i*i; iterate j = 2i, 3i, ... and always overwrite hpf[j] = i (and set lpf[j] = i only if lpf[j] == 0).",
            "O(log N) Factorization Query: while (num > 1) { int p = hpf[num]; while (num % p == 0) { num /= p; ... } } — max distinct primes for N ≤ 10⁷ is only 8!",
            "All Divisors Sieve: for i = 1..N, push i into divisors[j] for every multiple j = i, 2i, 3i, ... Total entries stored across all vectors = ∑ N/i ≈ N log N."
          ],
          formulas: [
            "Factorization steps ≤ log₂(N) ≤ 24 for N ≤ 10⁷",
            "Sum of all divisor lists up to N = ∑_{i=1}^N ⌊N/i⌋ = O(N log N)"
          ],
          complexity: "LPF/HPF Sieve: O(N log log N) + O(log N)/query · Divisors Sieve: O(N log N)",
          pitfalls: "Starting at i*i when building HPF/LPF skips updating prime factors for multiples between 2i and i² (e.g. HPF[6] would miss 3 if i*i > 6)! Always start at j = 2*i (or set lpf[i] = hpf[i] = i).",
          code: `vector<int> lpf(N, 0), hpf(N, 0);
for (int i = 2; i < N; ++i) {
    if (lpf[i] == 0) { // i is prime
        for (int j = i; j < N; j += i) {
            if (lpf[j] == 0) lpf[j] = i;
            hpf[j] = i;
        }
    }
}
// O(log X) Prime Factorization:
unordered_map<int, int> pf;
while (x > 1) {
    int p = hpf[x];
    while (x % p == 0) { pf[p]++; x /= p; }
}`,
          practice: []
        },
        {
          order: 19,
          ep: "EP 61",
          module: "mmi-pie",
          videoId: "Gd9w8m-klho",
          duration: "16:50",
          title: "Modular Multiplicative Inverse: Modular Division",
          summary: "Explains why modular division fails under naive %, defines the Modular Multiplicative Inverse (MMI), proves Fermat's Little Theorem computation A^{M−2} mod M for prime M, and derives fast nCr mod M precomputation.",
          keyPoints: [
            "(A / B) mod M ≠ ((A mod M) / (B mod M)) mod M! Instead, (A / B) mod M = (A · B⁻¹) mod M.",
            "Definition: B⁻¹ is the integer x ∈ [1, M−1] satisfying (B · x) ≡ 1 (mod M). Exists iff gcd(B, M) = 1.",
            "Fermat's Little Theorem (when M is prime and M ∤ A): A^{M−1} ≡ 1 (mod M) ⇒ A · A^{M−2} ≡ 1 (mod M), so A⁻¹ ≡ binExp(A, M−2, M).",
            "For arbitrary coprime (A, M) where M is composite, compute A⁻¹ via Extended Euclidean Algorithm (or A^{φ(M)−1} mod M).",
            "nCr mod M: precompute fact[N]; then nCr = fact[n] * inv(fact[r] * fact[n−r] % M) % M."
          ],
          formulas: [
            "(A · A⁻¹) ≡ 1 (mod M)   [exists iff gcd(A, M) = 1]",
            "Fermat's Little Theorem (prime M, A ≢ 0): A^{M−1} ≡ 1 (mod M)",
            "A⁻¹ ≡ A^{M−2} (mod M)   [prime M]",
            "C(n, r) mod M = fact[n] · ((fact[r] · fact[n−r]) % M)^{M−2} mod M"
          ],
          complexity: "Single MMI: O(log M) · nCr with O(N) fact[] + O(log M)/query (or O(1)/query with invFact[])",
          pitfalls: "Using A^{M−2} mod M when M is NOT prime or when A % M == 0! Also avoid computing separate inverses inside hot loops — combine denominator (fact[r] * fact[n-r]) % M and invert once, or precompute invFact[].",
          code: `long long modInv(long long a, long long M) {
    // Valid when M is prime and a % M != 0
    return binExpIter(a, M - 2, M);
}

long long nCr(int n, int r, long long M) {
    if (r < 0 || r > n) return 0;
    long long num = fact[n];
    long long den = (fact[r] * fact[n - r]) % M;
    return (num * modInv(den, M)) % M;
}`,
          practice: []
        },
        {
          order: 20,
          ep: "EP 62",
          module: "mmi-pie",
          videoId: "Ljo4tWiuZL0",
          duration: "10:13",
          title: "MMI Practice: Unlock the Door (HackerEarth)",
          summary: "Solves the HackerEarth problem 'Unlock the Door': count N-length passwords using K distinct symbols without repetition mod 10⁹+7 (T ≤ 10⁵, N ≤ K ≤ 10⁵) using precomputed factorials and MMI.",
          keyPoints: [
            "Combinatorics formulation: choose N symbols from K in C(K, N) ways, then permute them in N! ways ⇒ P(K, N) = C(K, N) × N! = K! / (K − N)!.",
            "With T ≤ 10⁵ queries and K ≤ 10⁵, recomputing factorials per query takes O(T·K) = 10¹⁰ ops (TLE!).",
            "Fix: precompute fact[0..10⁵] ONCE before reading queries in O(MAXK), then answer each query in O(log M) via (fact[K] * binExp(fact[K − N], M − 2, M)) % M."
          ],
          formulas: [
            "Answer = C(K, N) · N! mod M = K! / (K − N)! mod M",
            "Answer = (fact[K] · (fact[K − N])^{M − 2}) mod M"
          ],
          complexity: "Precompute: O(K) · Queries: O(T log M) · Space: O(K)",
          pitfalls: "Computing C(K, N) then multiplying by N! wastes work when fact[N] cancels out; also handle K < N if input bounds allow (returns 0).",
          code: `const int MAXN = 1e5 + 5;
const long long M = 1e9 + 7;
long long fact[MAXN];

// Call once in main:
// fact[0] = 1; for (int i = 1; i < MAXN; ++i) fact[i] = (fact[i-1] * i) % M;
void solveQuery(int n, int k) {
    if (n > k) { cout << 0 << "\\n"; return; }
    long long ans = (fact[k] * binExpIter(fact[k - n], M - 2, M)) % M;
    cout << ans << "\\n";
}`,
          practice: [
            { label: "HackerEarth: Unlock the Door", url: "https://www.hackerearth.com/practice/math/number-theory/basic-number-theory-1/practice-problems/algorithm/name-of-the-problem-unlock-the-door/" }
          ]
        },
        {
          order: 21,
          ep: "EP 63",
          module: "sieve",
          videoId: "xSfReASiKXo",
          duration: "18:21",
          title: "Must-Do Sieve Questions: Monk & Divisor Conundrum",
          summary: "Solves HackerEarth's 'Monk and Divisor Conundrum' (count array elements divisible by P or Q across T ≤ 2×10⁵ queries) using a harmonic multiples sieve and Inclusion-Exclusion.",
          keyPoints: [
            "Constraints: N, T, A[i], P, Q ≤ 2 × 10⁵. Brute force per query costs O(N·T) = 4×10¹⁰ (TLE!).",
            "Step 1: Count occurrences hsh[x] of every value x in array A.",
            "Step 2 (Sieve-style Multiples Count): for each i = 1..2×10⁵, sum hsh[j] over all multiples j = i, 2i, 3i, ... into multiples_ct[i] in O(MAX log MAX) time.",
            "Step 3 (Query in O(1)): elements divisible by P OR Q = multiples_ct[P] + multiples_ct[Q] − multiples_ct[lcm(P, Q)] via Inclusion-Exclusion!"
          ],
          formulas: [
            "multiples_ct[d] = ∑_{k=1}^{⌊MAX/d⌋} hsh[d · k]",
            "ans(P, Q) = multiples_ct[P] + multiples_ct[Q] − multiples_ct[lcm(P, Q)]"
          ],
          complexity: "Precompute: O(MAX log MAX) · Query: O(log(min(P,Q))) · Space: O(MAX)",
          pitfalls: "lcm(P, Q) can be as huge as (2×10⁵)² = 4 × 10¹⁰! Compute lcm with long long and check if (lcm_val < MAX) before indexing multiples_ct (if lcm ≥ MAX, 0 array elements are divisible by both!).",
          code: `const int MAXA = 200005;
int hsh[MAXA], multiples_ct[MAXA];
// After reading array A into hsh[x]++:
for (int i = 1; i < MAXA; ++i) {
    for (int j = i; j < MAXA; j += i) {
        multiples_ct[i] += hsh[j];
    }
}
// Query (p, q):
long long lcm = (1LL * p / __gcd(p, q)) * q;
long long ans = multiples_ct[p] + multiples_ct[q];
if (lcm < MAXA) ans -= multiples_ct[lcm];`,
          practice: [
            { label: "HackerEarth: Monk and Divisor Conundrum", url: "https://www.hackerearth.com/problem/algorithm/monk-and-divisor-conundrum-56e0eb99/" }
          ]
        },
        {
          order: 22,
          ep: "EP 64.1",
          module: "sieve",
          videoId: "Dg5D-k1rUgY",
          duration: "16:43",
          title: "All Sieve Concepts in ONE Medium-Hard Question (Logic)",
          summary: "Breaks down the medium-hard HackerEarth problem 'Hacker Decrypting Messages': given array A and Q queries X ≤ 10⁶, decide if X can become a^k (a ∈ A, k ≥ 1) after dividing by two (not necessarily distinct) primes.",
          keyPoints: [
            "Equivalent formulation: check whether there exist two primes p, q such that X / (p · q) belongs to the set of all powers {a^k | a ∈ A, k ≥ 1}.",
            "Key observation 1 (Powers Precomputation): for every a ∈ A (a ≥ 2), mark a¹, a², a³, ... ≤ 10⁶ in canRemove[] via a Sieve-like harmonic loop in O(M log M).",
            "Key observation 2 (HPF Prime Extraction): any X ≤ 10⁶ has at most 7 distinct prime factors because 2 × 3 × 5 × 7 × 11 × 13 × 17 × 19 > 10⁶!",
            "Therefore we extract X's distinct primes via HPF in O(log X) and test all C(7, 2) + 7 ≤ 28 pairs (p, q) dividing X!"
          ],
          formulas: [
            "Valid X  ⇔  ∃ primes p, q with (p·q) | X  and  canRemove[X / (p · q)] = true",
            "ω(X) ≤ 7 for all X ≤ 10⁶  (since 2·3·5·7·11·13·17·19 = 9,699,690 > 10⁶)"
          ],
          complexity: "Max prime pairs checked per query ≤ 28",
          pitfalls: "Notice p and q CAN be the same prime p = q (requiring p² | X)! And remember X / (p · q) can equal 1 if the problem allows or disallows k=0 — check whether 1 is reachable when 1 ∈ A or after exact reduction.",
          code: `// Mathematical reduction per query X:
// 1. Extract distinct primes pf of X via HPF[] in O(log X) -> |pf| <= 7
// 2. Try every pair (i, j) with 0 <= i <= j < |pf|:
//      long long prod = 1LL * pf[i] * pf[j];
//      if (X % prod == 0 && canRemove[X / prod]) -> YES!`,
          practice: [
            { label: "HackerEarth: Hacker Decrypting Messages", url: "https://www.hackerearth.com/practice/math/number-theory/basic-number-theory-2/practice-problems/algorithm/hacker-with-prime-bebe28ac/" }
          ]
        },
        {
          order: 23,
          ep: "EP 64.2",
          module: "sieve",
          videoId: "acm6Nnpvgmg",
          duration: "16:07",
          title: "All Sieve Concepts in ONE Medium-Hard Question (C++ Code)",
          summary: "Implements the complete O(M log M + Q(log X + ω(X)²)) C++ solution for 'Hacker Decrypting Messages', carefully avoiding integer overflow during power multiplication and handling duplicates in A.",
          keyPoints: [
            "Build HPF[2..10⁶] first in O(M log log M).",
            "Mark hsh[a] = 1 for elements in A; then iterate i = 2..10⁶: if hsh[i], loop j = i; j < MAX; j *= i (using long long j!) and set canRemove[j] = 1.",
            "Also note edge case: X / (p * q) == 1 must satisfy problem rules (usually 1 is only marked if 1 ∈ A, or depending on statement if X itself reduces to 1 -> check canRemove[1] or separate check).",
            "distinctPF(x) loops while (x > 1) pushing hpf[x] once and dividing out all powers of hpf[x]."
          ],
          formulas: [
            "Total runtime: O(M log log M + M log M + Q · (log M + 28)) ≈ ~2×10⁷ ops"
          ],
          complexity: "Time: O(M log M + Q log M) · Space: O(M)",
          pitfalls: "1) Multiplying j *= i inside int overflows for i = 10⁵; declare long long j! 2) Infinite loop if a = 1 is passed to j *= i (skip i = 1 in the power loop, handle canRemove[1] = hsh[1]).",
          code: `vector<int> distinctPF(int x, const vector<int>& hpf) {
    vector<int> ans;
    while (x > 1) {
        int p = hpf[x];
        while (x % p == 0) x /= p;
        ans.push_back(p);
    }
    return ans;
}

// Precompute canRemove:
for (int i = 2; i < MAXN; ++i) {
    if (hsh[i]) {
        for (long long j = i; j < MAXN; j *= i) canRemove[j] = 1;
    }
}
// Query X:
bool ok = false;
auto pf = distinctPF(x, hpf);
for (int i = 0; i < (int)pf.size() && !ok; ++i) {
    for (int j = i; j < (int)pf.size(); ++j) {
        int rem = x;
        if (rem % pf[i] == 0) rem /= pf[i]; else continue;
        if (rem % pf[j] == 0) rem /= pf[j]; else continue;
        if (rem == 1 || canRemove[rem]) { ok = true; break; }
    }
}`,
          practice: [
            { label: "HackerEarth: Hacker Decrypting Messages", url: "https://www.hackerearth.com/practice/math/number-theory/basic-number-theory-2/practice-problems/algorithm/hacker-with-prime-bebe28ac/" }
          ]
        },
        {
          order: 24,
          ep: "EP 65",
          module: "bits-masks",
          videoId: "0r2kXRQZ_lA",
          duration: "23:28",
          title: "Solve These Questions for Good Bit Manipulation Intuition",
          summary: "Solves two HackerEarth bit-intuition problems: 'Monk and his Father' (minimum daily coin drops using 2× doubling = popcount(P)) and 'A XOR Challenge' (maximizing A × B given A ⊕ B = C).",
          keyPoints: [
            "Problem 1 (Monk and his Father): Piggybank doubles overnight (×2 = left shift << 1) and you can add 1 rupee anytime (+1 = set LSB). Minimum coins added across all days to reach P is literally __builtin_popcountll(P)!",
            "Problem 2 (A XOR Challenge): Given C, find A, B < 2^{⌊log₂ C⌋ + 1} with A ⊕ B = C maximizing A × B.",
            "Greedy bit construction for A ⊕ B = C: wherever C has bit = 0, set BOTH bits of A and B to 1 (maximizes both!). Wherever C has bit = 1, A and B must differ — put 1 in A's MSB (highest bit of C) and 1 in ALL remaining C=1 bits in B so |A − B| is minimized, maximizing product A × B!"
          ],
          formulas: [
            "Monk & Father: Min Coins(P) = popcount(P)",
            "A XOR Challenge: C = A ⊕ B  ⇒  A + B fixed over C=1 bits; maximize A·B by balancing |A − B|"
          ],
          complexity: "Monk & Father: O(1) · A XOR Challenge: O(log C)",
          pitfalls: "In 'A XOR Challenge', placing ALL C=1 bits into A gives A = 2^k - 1 and smaller B, yielding a strictly smaller product A × B than putting the MSB of C into A and all lower C=1 bits into B!",
          code: `// 1. Monk and his Father:
cout << __builtin_popcountll(P) << "\\n";

// 2. A XOR Challenge (given C):
int bits = (int)log2(C) + 1;
long long a = 0, b = 0;
vector<int> setBits;
for (int i = 0; i < bits; ++i) {
    if (C & (1 << i)) setBits.push_back(i);
    else { a |= (1LL << i); b |= (1LL << i); } // 0 in C -> set both 1!
}
// Put MSB of C in A, and all remaining C=1 bits in B (balances A and B):
if (!setBits.empty()) {
    int msb = setBits.back();
    a |= (1LL << msb);
    for (int k = 0; k + 1 < (int)setBits.size(); ++k) b |= (1LL << setBits[k]);
}
cout << a * b << "\\n";`,
          practice: [
            { label: "HackerEarth: Monk and his Father", url: "https://www.hackerearth.com/practice/basic-programming/bit-manipulation/basics-of-bit-manipulation/practice-problems/algorithm/monk-and-his-father-93b639f4/" },
            { label: "HackerEarth: A XOR Challenge", url: "https://www.hackerearth.com/practice/basic-programming/bit-manipulation/basics-of-bit-manipulation/practice-problems/algorithm/xor-challenge-2420f189/" }
          ]
        },
        {
          order: 25,
          ep: "EP 66",
          module: "mmi-pie",
          videoId: "rrH3nZ9KjCY",
          duration: "20:15",
          title: "Inclusion-Exclusion Explained + The Three Musketeers",
          summary: "Covers the Principle of Inclusion-Exclusion (PIE) across multiple overlapping sets and combines it with bitmasking to solve HackerEarth's 'The Three Musketeers' (counting 3-student teams sharing at least one common vowel).",
          keyPoints: [
            "PIE rule: union size = ∑ (single sets) − ∑ (2-way intersections) + ∑ (3-way intersections) − ... alternating sign (−1)^{|S|+1}.",
            "The Three Musketeers: N ≤ 10⁴ student names; count triples {i, j, k} whose names share ≥ 1 vowel from {a, e, i, o, u}.",
            "Since there are only 5 vowels, represent each student's distinct vowels as a 5-bit mask (1..31) or string of sorted distinct vowels.",
            "Every non-empty subset mask S ⊆ {a,e,i,o,u} (2⁵−1 = 31 subsets) has cnt[S] students containing all vowels in S; they contribute C(cnt[S], 3) = cnt[S]·(cnt[S]−1)·(cnt[S]−2)/6 triples. Sum with + if |S| is odd and − if |S| is even!"
          ],
          formulas: [
            "|A₁ ∪ A₂ ∪ ... ∪ A_k| = ∑_{∅ ≠ S ⊆ {1..k}} (−1)^{|S|−1} |⋂_{i ∈ S} A_i|",
            "Triples sharing ≥ 1 vowel = ∑_{mask=1}^{31} (−1)^{popcount(mask)−1} · C(cnt[mask], 3)"
          ],
          complexity: "Time: O(N · 31 + 31) = O(N) · Space: O(32)",
          pitfalls: "Computing C(cnt, 3) in 32-bit int overflows when cnt ≈ 10⁴ (10¹² / 6 > INT_MAX)! Cast 1LL * c * (c - 1) * (c - 2) / 6.",
          code: `int vowelBit(char c) {
    if (c=='a') return 0; if (c=='e') return 1;
    if (c=='i') return 2; if (c=='o') return 3;
    if (c=='u') return 4; return -1;
}
long long cnt[32] = {};
for (const string& name : names) {
    int m = 0;
    for (char c : name) if (vowelBit(c) != -1) m |= (1 << vowelBit(c));
    // Increment count for every non-empty submask of m:
    for (int sub = m; sub > 0; sub = (sub - 1) & m) cnt[sub]++;
}
long long ans = 0;
for (int mask = 1; mask < 32; ++mask) {
    long long c = cnt[mask];
    long long ways = c * (c - 1) * (c - 2) / 6;
    if (__builtin_popcount(mask) & 1) ans += ways;
    else ans -= ways;
}`,
          practice: [
            { label: "HackerEarth: The Three Musketeers", url: "https://www.hackerearth.com/problem/algorithm/the-three-musketeers-6efd5f2d/" }
          ]
        }
      ],
      quiz: [
        {
          id: "q1",
          ep: "EP 11",
          question: "Why do most competitive programming problems ask for answers modulo 10^9 + 7 instead of 10^9 + 6?",
          options: [
            "10^9 + 7 is prime (ensuring modular inverses exist for all 1..M-1) and (10^9+7)^2 fits in 64-bit signed long long",
            "10^9 + 7 is a power of 2 so % becomes a single bitwise AND",
            "10^9 + 7 fits inside an unsigned 16-bit integer"
          ],
          answer: 0,
          explanation: "Primality gives every non-zero element mod M a modular inverse via Fermat's Little Theorem, and M^2 ≈ 10^18 < 9.22×10^18 prevents overflow during multiplication in long long."
        },
        {
          id: "q2",
          ep: "EP 47–49",
          question: "Which C++ expression converts an uppercase ASCII letter c ('A'..'Z') to lowercase without branching?",
          options: [
            "c & '_'",
            "c | ' '",
            "c ^ (1 << 0)"
          ],
          answer: 1,
          explanation: "' ' has ASCII 32 = (1 << 5), which is the single bit difference between uppercase ('A'=65) and lowercase ('a'=97). OR-ing with ' ' sets bit 5."
        },
        {
          id: "q3",
          ep: "EP 56",
          question: "In LeetCode SuperPow, modulus M = 1337 = 7 × 191. What is Euler's Totient φ(1337)?",
          options: [
            "1336",
            "1140",
            "1330"
          ],
          answer: 1,
          explanation: "Since 1337 = 7 × 191 with both factors prime, φ(1337) = (7 − 1) × (191 − 1) = 6 × 190 = 1140."
        },
        {
          id: "q4",
          ep: "EP 59–60",
          question: "Why must the Sieve inner loop NOT start at i*i when computing Highest Prime Factor (HPF)?",
          options: [
            "Because starting at i*i causes floating point precision issues",
            "Because multiples strictly between 2*i and i*i (like 6 = 2×3 for i=3) would miss having HPF updated",
            "Because HPF needs O(N^2) passes anyway"
          ],
          answer: 1,
          explanation: "For prime i = 3, i*i = 9 skips j = 6, so hpf[6] would remain 2 instead of being updated to 3."
        },
        {
          id: "q5",
          ep: "EP 61",
          question: "When does the Modular Multiplicative Inverse A⁻¹ mod M exist?",
          options: [
            "Always, for every A and M > 1",
            "Only when M is a power of 2",
            "If and only if gcd(A, M) = 1"
          ],
          answer: 2,
          explanation: "Ax ≡ 1 (mod M) has a solution iff Ax + My = 1 has integer solutions, which by Bézout's Identity holds iff gcd(A, M) = 1."
        },
        {
          id: "q6",
          ep: "EP 64",
          question: "At most how many DISTINCT prime factors can any integer X ≤ 10^6 have?",
          options: [
            "7",
            "20",
            "100"
          ],
          answer: 0,
          explanation: "The product of the first 8 primes is 2×3×5×7×11×13×17×19 = 9,699,690 > 10^6, so X ≤ 10^6 can have at most 7 distinct prime factors."
        }
      ]
    }
  ]
};

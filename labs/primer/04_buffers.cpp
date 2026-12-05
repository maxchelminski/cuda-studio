#include "check.hpp"
#include <vector>

void copy_first(const float* input, float* output, int n) {
    if (n > 0) {
        output[0] = input[0];
    }
}

void scale(const float* input, float* output, int n, float factor) {
    // STUDENT: Fill exactly n output slots. Start from copy_first above.
    copy_first(input, output, n);
}

int main() {
    std::vector<float> in = {2, -1, 0, 6};
    std::vector<float> out(5, 99); // final slot is a guard
    scale(in.data(), out.data(), 4, 0.5f);
    bool ok = true;
    float expected[] = {1, -0.5f, 0, 3, 99};
    for (int i = 0; i < 5; ++i) {
        ok = check("slot " + std::to_string(i), out[i], expected[i]) && ok;
    }
    scale(in.data(), out.data(), 0, 5);
    return check("empty call preserved output", out[0], 1.0f) && ok ? 0 : 1;
}

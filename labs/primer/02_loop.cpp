#include "check.hpp"
#include <vector>

int total(const std::vector<int>& samples) {
    int sum = 0;
    for (int sample : samples) {
        sum += sample;
    }
    return sum;
}

int count_over(const std::vector<int>& samples, int budget) {
    // STUDENT: Count frames strictly over budget. Keep the input unchanged.
    return 0;
}

int main() {
    std::vector<int> frames = {10, 16, 25, 17};
    std::cout << "Total frame time: " << total(frames) << " ms\n";
    bool a = check("strictly over 16", count_over(frames, 16), 2);
    bool b = check("exact tie", count_over({16}, 16), 0);
    bool c = check("empty trace", count_over({}, 16), 0);
    return a && b && c ? 0 : 1;
}

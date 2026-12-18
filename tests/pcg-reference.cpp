#include <iostream>
#include "pcg_random.hpp"
int main(){for(int k=0;k<3;k++){pcg64 rng(pcg_detail::pcg128_t(k),pcg_detail::pcg128_t(54+k));for(int i=0;i<8;i++)std::cout<<rng()<<"\n";}}

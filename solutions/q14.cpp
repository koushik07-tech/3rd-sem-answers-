#include <bits/stdc++.h>
using namespace std;
int main(){ int n; cin>>n; map<long long,int> f; for(int i=0;i<n;i++){ long long x; cin>>x; f[x]++; }
  long long best=0; int bc=0; for(auto&[v,c]:f) if(c>bc){bc=c;best=v;}   // map is sorted -> first max is smallest
  cout<<best<<endl; }

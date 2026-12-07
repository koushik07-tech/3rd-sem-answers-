#include <bits/stdc++.h>
using namespace std;
int main(){ int n; cin>>n; vector<int> a(n); for(auto&x:a)cin>>x;
  priority_queue<pair<int,int>> pq; for(int i=0;i<n;i++) pq.push({a[i],i});
  vector<string> res(n); int rank=1;
  while(!pq.empty()){ int idx=pq.top().second; pq.pop();
    res[idx]= rank==1?"Gold Medal": rank==2?"Silver Medal": rank==3?"Bronze Medal": to_string(rank); rank++; }
  for(auto&s:res) cout<<s<<"\n"; }

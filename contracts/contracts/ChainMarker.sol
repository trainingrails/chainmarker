// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ChainMarker — On-chain URL bookmarks and highlights
contract ChainMarker {
    struct Marker {
        address author;
        string url;
        string title;
        string note;
        string tag;
        uint256 timestamp;
    }

    Marker[] public markers;
    mapping(address => uint256[]) public myMarkers;
    mapping(string => uint256[]) private taggedMarkers;
    string[] public allTags;
    mapping(string => bool) private tagExists;
    uint256 public totalMarkers;

    event Marked(uint256 indexed id, address author, string url, string tag);

    function mark(
        string calldata url,
        string calldata title,
        string calldata note,
        string calldata tag
    ) external returns (uint256) {
        require(bytes(url).length > 0, "No URL");
        require(bytes(title).length > 0, "No title");
        uint256 id = markers.length;
        markers.push(Marker(msg.sender, url, title, note, tag, block.timestamp));
        myMarkers[msg.sender].push(id);
        if (bytes(tag).length > 0) {
            taggedMarkers[tag].push(id);
            if (!tagExists[tag]) {
                allTags.push(tag);
                tagExists[tag] = true;
            }
        }
        totalMarkers++;
        emit Marked(id, msg.sender, url, tag);
        return id;
    }

    function getRecent(uint256 count) external view returns (
        address[] memory authors, string[] memory urls, string[] memory titles,
        string[] memory notes, string[] memory tags, uint256[] memory timestamps
    ) {
        uint256 len = markers.length;
        uint256 n = count > len ? len : count;
        authors = new address[](n); urls = new string[](n); titles = new string[](n);
        notes = new string[](n); tags = new string[](n); timestamps = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            Marker storage m = markers[len - 1 - i];
            authors[i] = m.author; urls[i] = m.url; titles[i] = m.title;
            notes[i] = m.note; tags[i] = m.tag; timestamps[i] = m.timestamp;
        }
    }

    function getByTag(string calldata tag, uint256 count) external view returns (
        address[] memory authors, string[] memory urls, string[] memory titles, uint256[] memory timestamps
    ) {
        uint256[] storage ids = taggedMarkers[tag];
        uint256 len = ids.length;
        uint256 n = count > len ? len : count;
        authors = new address[](n); urls = new string[](n); titles = new string[](n); timestamps = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            Marker storage m = markers[ids[len - 1 - i]];
            authors[i] = m.author; urls[i] = m.url; titles[i] = m.title; timestamps[i] = m.timestamp;
        }
    }

    function getMyMarkerIds() external view returns (uint256[] memory) { return myMarkers[msg.sender]; }
    function getTags() external view returns (string[] memory) { return allTags; }
    function total() external view returns (uint256) { return markers.length; }
}

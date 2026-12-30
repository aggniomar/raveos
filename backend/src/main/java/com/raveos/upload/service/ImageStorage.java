package com.raveos.upload.service;

/** Where pictures are kept: the disk for development, Cloudinary online. */
public interface ImageStorage {

    /** Saves the picture and returns the address to show it. */
    String save(byte[] picture, ImageType type);

    /** Deletes a picture. An address that is not from this storage is ignored. */
    void delete(String url);
}
